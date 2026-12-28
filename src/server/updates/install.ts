import { createHash } from "node:crypto";
import { execFile, spawn } from "node:child_process";
import { mkdir, mkdtemp, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";
import { checkForUpdates } from "./check";
import type { BuildInfo } from "@/lib/build-info";

const MAX_ARCHIVE_BYTES = 250_000_000;
const MAX_INSTALLER_BYTES = 200_000_000;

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
  extractInstaller?: (archive: Buffer, version: string) => Promise<string>;
  launchInstaller?: (installerPath: string) => Promise<void>;
};

function verifyInstallerArchive(archive: Buffer, expectedSize: number, expectedSha256: string): void {
  if (archive.length === 0 || archive.length > MAX_ARCHIVE_BYTES) {
    throw new UpdateInstallError("The downloaded installer package has an invalid size.", 502);
  }
  if (archive.length !== expectedSize) {
    throw new UpdateInstallError("The installer package size does not match GitHub's artifact metadata.", 502);
  }
  if (
    archive.length < 4 ||
    archive[0] !== 0x50 ||
    archive[1] !== 0x4b ||
    !/^[a-f0-9]{64}$/i.test(expectedSha256)
  ) {
    throw new UpdateInstallError("The downloaded installer package is not a valid ZIP archive.", 502);
  }

  const actualSha256 = createHash("sha256").update(archive).digest("hex");
  if (actualSha256 !== expectedSha256.toLowerCase()) {
    throw new UpdateInstallError("Installer integrity verification failed. The downloaded file was rejected.", 502);
  }
}

export async function extractWindowsInstaller(archive: Buffer, version: string): Promise<string> {
  const stagingDirectory = await mkdtemp(join(tmpdir(), "atom-update-"));
  const archivePath = join(stagingDirectory, "installer-artifact.zip");
  const extractionDirectory = join(stagingDirectory, "extracted");
  await writeFile(archivePath, archive);
  await mkdir(extractionDirectory, { recursive: true });

  const command = [
    "$ErrorActionPreference = 'Stop'",
    "Add-Type -AssemblyName System.IO.Compression.FileSystem",
    "[System.IO.Compression.ZipFile]::ExtractToDirectory($env:ATOM_UPDATE_ARCHIVE, $env:ATOM_UPDATE_DESTINATION)",
  ].join("; ");

  await new Promise<void>((resolveProcess, rejectProcess) => {
    execFile(
      "powershell.exe",
      ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", command],
      {
        windowsHide: true,
        timeout: 90_000,
        maxBuffer: 1024 * 1024,
        env: {
          ...process.env,
          ATOM_UPDATE_ARCHIVE: archivePath,
          ATOM_UPDATE_DESTINATION: extractionDirectory,
        },
      },
      (_error, _stdout, stderr) => {
        if (_error) {
          rejectProcess(new UpdateInstallError(
            "The verified installer package could not be extracted." +
              (stderr ? " " + stderr.trim().slice(0, 300) : ""),
            500,
          ));
          return;
        }
        resolveProcess();
      },
    );
  });

  const expectedName = "Atom-Setup-" + version + ".exe";
  const entries = await readdir(extractionDirectory, { withFileTypes: true });
  if (entries.length !== 1 || entries[0]?.name !== expectedName || !entries[0].isFile()) {
    await rm(stagingDirectory, { recursive: true, force: true });
    throw new UpdateInstallError("The verified package did not contain the expected Atom installer.", 502);
  }

  const extractionRoot = resolve(extractionDirectory);
  const installerPath = resolve(extractionRoot, expectedName);
  if (!installerPath.startsWith(extractionRoot + sep)) {
    await rm(stagingDirectory, { recursive: true, force: true });
    throw new UpdateInstallError("The installer path failed validation.", 502);
  }

  const installerStats = await stat(installerPath);
  if (!installerStats.isFile() || installerStats.size <= 0 || installerStats.size > MAX_INSTALLER_BYTES) {
    await rm(stagingDirectory, { recursive: true, force: true });
    throw new UpdateInstallError("The extracted installer has an invalid size.", 502);
  }

  return installerPath;
}

export async function launchWindowsInstaller(installerPath: string): Promise<void> {
  await new Promise<void>((resolveSpawn, rejectSpawn) => {
    // Delay launch slightly so the local API can return its response before NSIS stops the current server.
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

  const downloadResponse = await fetcher(
    "https://api.github.com/repos/snowep/Atom/actions/artifacts/" +
      String(update.installer.artifactId) +
      "/zip",
    {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "Atom-Verified-Installer",
      },
      cache: "no-store",
      redirect: "follow",
      signal: AbortSignal.timeout(120_000),
    },
  );

  if (!downloadResponse.ok) {
    throw new UpdateInstallError("GitHub could not download the validated installer artifact.", 502);
  }

  const contentLength = downloadResponse.headers.get("content-length");
  if (contentLength && Number(contentLength) !== update.installer.sizeInBytes) {
    throw new UpdateInstallError("The installer download size does not match GitHub's artifact metadata.", 502);
  }

  const reader = downloadResponse.body?.getReader();
  if (!reader) {
    throw new UpdateInstallError("GitHub returned an empty installer download.", 502);
  }
  const chunks: Buffer[] = [];
  let downloadedBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      downloadedBytes += value.byteLength;
      if (downloadedBytes > MAX_ARCHIVE_BYTES || downloadedBytes > update.installer.sizeInBytes) {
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
  const archive = Buffer.concat(chunks, downloadedBytes);
  verifyInstallerArchive(archive, update.installer.sizeInBytes, update.installer.sha256);

  const extractInstaller = dependencies.extractInstaller ?? extractWindowsInstaller;
  const launchInstaller = dependencies.launchInstaller ?? launchWindowsInstaller;
  const installerPath = await extractInstaller(archive, update.availableVersion);
  await launchInstaller(installerPath);

  return {
    version: update.availableVersion,
    fileName: update.installer.fileName,
    sha256: update.installer.sha256,
    sizeInBytes: update.installer.sizeInBytes,
    message: "The installer was downloaded, SHA-256 verified, and launched. Complete setup to restart Atom.",
  };
}
