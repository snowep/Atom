import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkForUpdates } from "./check";
import type { BuildInfo } from "@/lib/build-info";

const MAX_INSTALLER_BYTES = 100_000_000;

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
  message: string;
};

export type UpdateInstallDependencies = {
  fetcher?: typeof fetch;
  installed?: BuildInfo;
  platform?: NodeJS.Platform;
  saveInstaller?: (installer: Buffer, fileName: string) => Promise<string>;
  launchInstaller?: (installerPath: string) => Promise<void>;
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

export async function saveVerifiedInstaller(installer: Buffer, fileName: string): Promise<string> {
  if (!/^Atom-Setup-v\d+\.\d+\.\d+\.\d+\.exe$/.test(fileName)) {
    throw new UpdateInstallError("The installer filename failed validation.", 502);
  }
  const directory = await mkdtemp(join(tmpdir(), "atom-update-"));
  const installerPath = join(directory, fileName);
  await writeFile(installerPath, installer, { flag: "wx", mode: 0o700 });
  return installerPath;
}

export async function launchWindowsInstaller(installerPath: string): Promise<void> {
  await new Promise<void>((resolveSpawn, rejectSpawn) => {
    const child = spawn(
      "powershell.exe",
      [
        "-NoProfile",
        "-NonInteractive",
        "-ExecutionPolicy",
        "Bypass",
        "-Command",
        "Start-Sleep -Seconds 2; Start-Process -FilePath $env:ATOM_INSTALLER_PATH",
      ],
      {
        detached: true,
        stdio: "ignore",
        windowsHide: true,
        env: { ...process.env, ATOM_INSTALLER_PATH: installerPath },
      },
    );
    child.once("error", () => rejectSpawn(
      new UpdateInstallError("Windows could not start the Atom installer.", 500),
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
    throw new UpdateInstallError(
      update.state === "source-ahead"
        ? update.message
        : "There is no validated Atom installer available to install.",
      409,
    );
  }

  const downloadResponse = await fetcher(update.installer.downloadUrl, {
    cache: "no-store",
    redirect: "follow",
    signal: AbortSignal.timeout(120_000),
  });
  if (!downloadResponse.ok) {
    throw new UpdateInstallError("The public Atom installer could not be downloaded.", 502);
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

  const saveInstaller = dependencies.saveInstaller ?? saveVerifiedInstaller;
  const launchInstaller = dependencies.launchInstaller ?? launchWindowsInstaller;
  const installerPath = await saveInstaller(installer, update.installer.fileName);
  await launchInstaller(installerPath);

  return {
    version: update.availableVersion,
    fileName: update.installer.fileName,
    sha256: update.installer.sha256,
    sizeInBytes: update.installer.sizeInBytes,
    message: "The installer was downloaded, SHA-256 verified, and launched. Complete setup to restart Atom.",
  };
}
