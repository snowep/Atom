import { createHash, randomUUID } from "node:crypto";
import { execFile, spawn } from "node:child_process";
import { mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { checkForUpdates } from "./check";
import { buildInfo, type BuildInfo } from "@/lib/build-info";

const MAX_INSTALLER_BYTES = 100_000_000;
const execFileAsync = promisify(execFile);

export class UpdateInstallError extends Error {
  constructor(message: string, readonly statusCode = 500) {
    super(message);
    this.name = "UpdateInstallError";
  }
}

export type UpdateInstallResult = {
  version: string;
  fileName: string;
  sha256: string;
  sizeInBytes: number;
  downloadPath: string;
  message: string;
};

export type UpdateInstallDependencies = {
  fetcher?: typeof fetch;
  installed?: BuildInfo;
  platform?: NodeJS.Platform;
  saveInstaller?: (installer: Buffer, fileName: string) => Promise<string>;
  launchInstaller?: (installerPath: string) => Promise<void>;
  verifyAuthenticode?: (installerPath: string, expectedThumbprint?: string | null) => Promise<void>;
};

function verifyInstaller(installer: Buffer, expectedSize: number, expectedSha256: string): void {
  if (installer.length <= 2 || installer.length > MAX_INSTALLER_BYTES || installer.length !== expectedSize) {
    throw new UpdateInstallError("The downloaded installer size does not match its verified manifest.", 502);
  }
  if (installer[0] !== 0x4d || installer[1] !== 0x5a) {
    throw new UpdateInstallError("The downloaded file is not a valid Windows executable.", 502);
  }
  if (!/^[a-f0-9]{64}$/i.test(expectedSha256)) {
    throw new UpdateInstallError("The installer manifest contains an invalid SHA-256 digest.", 502);
  }
  const actualSha256 = createHash("sha256").update(installer).digest("hex");
  if (actualSha256 !== expectedSha256.toLowerCase()) {
    throw new UpdateInstallError("Installer integrity verification failed. The downloaded file was rejected.", 502);
  }
}

export function validateWindowsAuthenticodeState(
  status: unknown,
  signerThumbprint: unknown,
  expectedThumbprint?: string | null,
): void {
  const expected = (expectedThumbprint ?? "").replace(/\\s+/g, "").toUpperCase();
  if (expected && !/^[A-F0-9]{40}$/.test(expected)) {
    throw new UpdateInstallError("Atom's pinned installer publisher thumbprint is invalid.", 502);
  }

  // An unsigned executable is permitted when the release was built without a
  // signing certificate. Its bytes must still match the trusted release
  // manifest's SHA-256 digest before this check is reached.
  if (status === "NotSigned") return;

  if (status !== "Valid") {
    throw new UpdateInstallError(
      "The downloaded installer has an invalid Authenticode signature (" + String(status) + ").",
      502,
    );
  }

  const actual = typeof signerThumbprint === "string"
    ? signerThumbprint.replace(/\\s+/g, "").toUpperCase()
    : "";
  if (expected && actual !== expected) {
    throw new UpdateInstallError("Installer publisher does not match the Atom-pinned certificate.", 502);
  }
}

async function verifyWindowsAuthenticodeSignature(
  installerPath: string,
  expectedThumbprint?: string | null,
): Promise<void> {
  const expected = (expectedThumbprint ?? "").replace(/\s+/g, "").toUpperCase();
  if (expected && !/^[A-F0-9]{40}$/.test(expected)) {
    throw new UpdateInstallError("Atom's pinned installer publisher thumbprint is invalid.", 502);
  }

  const script = [
    "$ErrorActionPreference = 'Stop'",
    "$signature = Get-AuthenticodeSignature -LiteralPath $env:ATOM_INSTALLER_PATH",
    "$thumbprint = if ($signature.SignerCertificate) { $signature.SignerCertificate.Thumbprint.Replace(' ', '').ToUpperInvariant() } else { $null }",
    "[pscustomobject]@{ status = [string]$signature.Status; signerThumbprint = $thumbprint } | ConvertTo-Json -Compress",
  ].join("; ");

  let signatureResult: { status?: unknown; signerThumbprint?: unknown };
  try {
    const { stdout } = await execFileAsync("powershell.exe", [
      "-NoLogo",
      "-NoProfile",
      "-NonInteractive",
      "-ExecutionPolicy",
      "AllSigned",
      "-Command",
      script,
    ], {
      windowsHide: true,
      timeout: 30_000,
      env: {
        ...process.env,
        ATOM_INSTALLER_PATH: installerPath,
        ATOM_CODESIGN_EXPECTED_THUMBPRINT: expected,
      },
    });
    signatureResult = JSON.parse(stdout.trim()) as { status?: unknown; signerThumbprint?: unknown };
  } catch {
    throw new UpdateInstallError("Windows could not inspect the downloaded installer's Authenticode status.", 502);
  }

  validateWindowsAuthenticodeState(
    signatureResult.status,
    signatureResult.signerThumbprint,
    expected,
  );
}

async function verifyInstallerAuthenticode(
  installer: Buffer,
  fileName: string,
  expectedThumbprint: string | null | undefined,
  verifier: (installerPath: string, expectedThumbprint?: string | null) => Promise<void>,
): Promise<void> {
  const directory = await mkdtemp(join(tmpdir(), "atom-installer-signature-"));
  const installerPath = join(directory, fileName);
  try {
    await writeFile(installerPath, installer, { flag: "wx", mode: 0o600 });
    await verifier(installerPath, expectedThumbprint);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

export async function saveVerifiedInstaller(
  installer: Buffer,
  fileName: string,
  downloadDirectory = join(process.env.USERPROFILE ?? homedir(), "Downloads", "Atom"),
): Promise<string> {
  if (!/^Atom-Setup-v\d+\.\d+\.\d+\.\d+\.exe$/.test(fileName)) {
    throw new UpdateInstallError("The installer filename failed validation.", 502);
  }

  const installerPath = join(downloadDirectory, fileName);
  const pendingPath = join(downloadDirectory, "." + fileName + "." + randomUUID() + ".part");

  try {
    await mkdir(downloadDirectory, { recursive: true });
    await writeFile(pendingPath, installer, { flag: "wx", mode: 0o600 });
    // Rename the fully written temporary file over the previous installer in one filesystem operation.
    // Do not delete the previous verified installer first: if replacement fails, it must remain usable.
    await rename(pendingPath, installerPath);
    return installerPath;
  } catch (error) {
    await rm(pendingPath, { force: true }).catch(() => undefined);
    const reason = error instanceof Error ? error.message : "file system error";
    throw new UpdateInstallError(
      "The verified installer could not be saved in Downloads\\Atom (" + reason + ").",
      507,
    );
  }
}

export async function launchWindowsInstaller(installerPath: string): Promise<void> {
  await new Promise<void>((resolveSpawn, rejectSpawn) => {
    const child = spawn(installerPath, [], {
      detached: true,
      stdio: "ignore",
      windowsHide: false,
    });

    child.once("error", () => rejectSpawn(
      new UpdateInstallError("Windows could not start the downloaded Atom installer.", 500),
    ));
    child.once("spawn", () => {
      child.unref();
      resolveSpawn();
    });
  });
}

export async function downloadAndLaunchLatestUpdate(
  dependencies: UpdateInstallDependencies = {},
): Promise<UpdateInstallResult> {
  const platform = dependencies.platform ?? process.platform;
  const fetcher = dependencies.fetcher ?? fetch;
  if (platform !== "win32") {
    throw new UpdateInstallError("Direct installer download and launch is supported by the packaged Windows client.", 501);
  }

  const update = await checkForUpdates(fetcher, dependencies.installed);
  if (update.state !== "available" || !update.availableVersion || !update.installer) {
    throw new UpdateInstallError(update.message, update.state === "unavailable" ? 503 : 409);
  }

  const downloadResponse = await fetcher(update.installer.downloadUrl, {
    cache: "no-store",
    redirect: "follow",
    signal: AbortSignal.timeout(120_000),
  });
  if (!downloadResponse.ok) {
    throw new UpdateInstallError("The public Atom installer could not be downloaded (HTTP " + downloadResponse.status + ").", 502);
  }

  const contentLength = downloadResponse.headers.get("content-length");
  if (contentLength && (!/^\d+$/.test(contentLength) || Number(contentLength) !== update.installer.sizeInBytes)) {
    throw new UpdateInstallError("The installer response size does not match its verified manifest.", 502);
  }

  const reader = downloadResponse.body?.getReader();
  if (!reader) {
    throw new UpdateInstallError("The public installer response was empty.", 502);
  }

  const chunks: Buffer[] = [];
  let downloadedBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      downloadedBytes += value.byteLength;
      if (downloadedBytes > MAX_INSTALLER_BYTES || downloadedBytes > update.installer.sizeInBytes) {
        await reader.cancel();
        throw new UpdateInstallError("The installer download exceeded its declared size limit.", 502);
      }
      chunks.push(Buffer.from(value));
    }
  } catch (error) {
    if (error instanceof UpdateInstallError) throw error;
    throw new UpdateInstallError("The installer download was interrupted before verification completed.", 502);
  } finally {
    reader.releaseLock();
  }

  const installer = Buffer.concat(chunks, downloadedBytes);
  verifyInstaller(installer, update.installer.sizeInBytes, update.installer.sha256);
  await verifyInstallerAuthenticode(
    installer,
    update.installer.fileName,
    (dependencies.installed ?? buildInfo).signingCertificateThumbprint,
    dependencies.verifyAuthenticode ?? verifyWindowsAuthenticodeSignature,
  );

  const saveInstaller = dependencies.saveInstaller ?? saveVerifiedInstaller;
  const launchInstaller = dependencies.launchInstaller ?? launchWindowsInstaller;
  const installerPath = await saveInstaller(installer, update.installer.fileName);
  await launchInstaller(installerPath);

  return {
    version: update.availableVersion,
    fileName: update.installer.fileName,
    sha256: update.installer.sha256,
    sizeInBytes: update.installer.sizeInBytes,
    downloadPath: installerPath,
    message: "The SHA-256 verified installer was saved to " + installerPath + " and opened. Complete setup to restart Atom.",
  };
}
