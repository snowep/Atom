import { spawn } from "node:child_process";
import { promisify } from "node:util";
import { execFile as execFileCallback } from "node:child_process";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { isGreaterVersion, parseReleaseNotes, resolveReleaseVersion } from "../src/lib/release-notes";
import { restoreUpdaterStash } from "../src/lib/updater-stash";

const execFile = promisify(execFileCallback);
const cwd = process.cwd();
const localDir = join(cwd, ".local");
const statusPath = join(localDir, "update-status.json");
const requestPath = join(localDir, "update-request.json");
type Change = { category: string; title: string; description: string };
type Status = { available: boolean; currentVersion: string; targetVersion: string; targetCommit: string; changelog: Change[]; checkedAt: string; applying: boolean; appliedVersion?: string; error?: string; blockedReason?: string };
let checking = false;
let applying = false;
let processingRequest = false;
let shuttingDown = false;

function log(message: string) { console.log(`[ATOM updater] ${message}`); }
async function git(args: string[]) {
  const { stdout } = await execFile("git", args, { cwd, windowsHide: true, maxBuffer: 10 * 1024 * 1024 });
  return stdout.trim();
}
async function writeStatus(status: Status) {
  await mkdir(localDir, { recursive: true });
  const tmp = `${statusPath}.tmp`;
  await writeFile(tmp, JSON.stringify(status, null, 2), "utf8");
  await rename(tmp, statusPath);
}
async function readStatus(): Promise<Status> {
  try { return JSON.parse(await readFile(statusPath, "utf8")) as Status; }
  catch { return { available: false, currentVersion: "unknown", targetVersion: "unknown", targetCommit: "", changelog: [], checkedAt: "", applying: false }; }
}
async function checkForUpdates() {
  if (checking || applying || shuttingDown) return;
  checking = true;
  try {
    const branch = await git(["branch", "--show-current"]);
    if (branch !== "main") throw new Error("The local updater only tracks main. Switch to main to check for updates.");
    const localPackage = JSON.parse(await readFile(join(cwd, "package.json"), "utf8")) as { version?: unknown; atomVersion?: unknown };
    const currentVersion = resolveReleaseVersion(localPackage);
    if (!currentVersion) throw new Error("The installed Atom release version is invalid.");
    await git(["fetch", "--quiet", "origin", "main"]);
    const target = await git(["rev-parse", "FETCH_HEAD"]);
    const count = Number(await git(["rev-list", "--count", `HEAD..${target}`]));
    const targetPackage = JSON.parse(await git(["show", `${target}:package.json`])) as { version?: unknown; atomVersion?: unknown };
    const targetVersion = resolveReleaseVersion(targetPackage);
    if (!targetVersion) throw new Error("The published Atom release version is invalid.");
    const releaseNotes = await git(["show", `${target}:CHANGELOG.md`]).catch(() => "");
    const changelog = parseReleaseNotes(releaseNotes, targetVersion);
    const fastForward = count === 0 || await execFile("git", ["merge-base", "--is-ancestor", "HEAD", target], { cwd, windowsHide: true }).then(() => true).catch(() => false);
    const previous = await readStatus();
    let blockedReason: string | undefined;
    if (!fastForward) blockedReason = "Local and GitHub branches have diverged. Update is blocked to protect local history.";
    else if (count > 0 && !isGreaterVersion(targetVersion, currentVersion)) blockedReason = "This build contains changes but its app version was not increased. The update is blocked until a new release version is published.";
    else if (count > 0 && changelog.length === 0) blockedReason = `Release notes for v${targetVersion} are missing. The update is blocked until player-facing changes are documented.`;
    await writeStatus({
      available: count > 0, currentVersion, targetVersion, targetCommit: target, changelog,
      checkedAt: new Date().toISOString(), applying: false,
      ...(previous.appliedVersion ? { appliedVersion: previous.appliedVersion } : {}),
      ...(blockedReason ? { blockedReason } : {}),
    });
    log(count ? `Found update v${currentVersion} → v${targetVersion} on origin/${branch}; waiting for approval.` : `No updates available on ${branch}.`);
  } catch (error) {
    const previous = await readStatus();
    const message = error instanceof Error ? error.message : String(error);
    const branchMismatch = message.includes("only tracks main");
    await writeStatus({
      ...previous,
      ...(branchMismatch ? { available: false, targetCommit: "", changelog: [], blockedReason: message } : {}),
      checkedAt: new Date().toISOString(), applying: false, error: message,
    });
    log(`Update check failed: ${message}.`);
  } finally { checking = false; }
}
async function applyUpdate() {
  if (applying || checking || shuttingDown) return;
  applying = true;
  let stashOid: string | undefined;
  let stashRestored = false;
  try {
    const available = await readStatus();
    if (!available.available) { log("No update is available."); return; }
    if (available.blockedReason) throw new Error(available.blockedReason);
    const branch = await git(["branch", "--show-current"]);
    if (branch !== "main") throw new Error("The local updater only applies updates on main.");
    const previousHead = await git(["rev-parse", "HEAD"]);
    if (await git(["status", "--porcelain"])) {
      const stashMessage = `ATOM updater: preserve local work (${process.pid}-${Date.now()})`;
      await git(["stash", "push", "--include-untracked", "--message", stashMessage]);
      const stashEntries = await git(["stash", "list", "--format=%H%x09%gs"]);
      const updaterEntry = stashEntries.split("\n").find(line => line.includes(stashMessage));
      stashOid = updaterEntry?.split("\t", 1)[0];
      if (!stashOid) throw new Error("Could not identify the updater's exact stash; update cancelled.");
    }
    await git(["fetch", "--quiet", "origin", "main"]);
    const remoteHead = await git(["rev-parse", "FETCH_HEAD"]);
    if (remoteHead !== available.targetCommit) {
      await writeStatus({ ...available, available: false, targetCommit: "", changelog: [], applying: false, checkedAt: new Date().toISOString(), error: "GitHub changed after you reviewed the changelog. Check again to review the newer update." });
      return;
    }
    const fastForward = await execFile("git", ["merge-base", "--is-ancestor", previousHead, remoteHead], { cwd, windowsHide: true }).then(() => true).catch(() => false);
    if (!fastForward) throw new Error("Branches diverged while waiting for approval; no remote changes applied.");
    const remotePackage = JSON.parse(await git(["show", `${remoteHead}:package.json`])) as { version?: unknown; atomVersion?: unknown };
    const remoteVersion = resolveReleaseVersion(remotePackage);
    if (!remoteVersion) throw new Error("The reviewed Atom release version is invalid.");
    const remoteChangelog = await git(["show", `${remoteHead}:CHANGELOG.md`]).catch(() => "");
    if (remoteVersion !== available.targetVersion || !isGreaterVersion(remoteVersion, available.currentVersion)) {
      throw new Error("The reviewed release version is no longer valid. Check for updates again.");
    }
    if (parseReleaseNotes(remoteChangelog, remoteVersion).length === 0) {
      throw new Error("The reviewed release has no valid player-facing changelog. Update cancelled.");
    }
    await writeStatus({ ...available, applying: true, error: undefined });
    await git(["merge", "--ff-only", available.targetCommit]);
    const restored = await restoreUpdaterStash(stashOid ?? "", git);
    stashRestored = true;
    if (restored) log("Local changes restored.");
    else log(`Local changes remain preserved in Git stash (${stashOid}); resolve conflicts before dropping the stash.`);
    const changed = await git(["diff", "--name-only", previousHead, "HEAD"]);
    if (changed.split("\n").some(file => file === "package.json" || file === "pnpm-lock.yaml")) {
      const pm = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
      await new Promise<void>((resolve, reject) => {
        const child = spawn(pm, ["install", "--no-frozen-lockfile"], { cwd, stdio: "inherit", shell: process.platform === "win32", windowsHide: true });
        child.once("error", reject);
        child.once("exit", code => code === 0 ? resolve() : reject(new Error(`pnpm install exited with code ${code}`)));
      });
    }
    const installedPackage = JSON.parse(await readFile(join(cwd, "package.json"), "utf8")) as { version?: unknown; atomVersion?: unknown };
    const installedVersion = resolveReleaseVersion(installedPackage) ?? available.targetVersion;
    const revision = await git(["rev-parse", "HEAD"]);
    await writeStatus({ available: false, currentVersion: installedVersion, targetVersion: installedVersion, targetCommit: revision, changelog: [], checkedAt: new Date().toISOString(), applying: false, appliedVersion: installedVersion, ...(!restored ? { error: "Update installed, but local changes remain in Git stash and need manual recovery." } : {}) });
    log(`Update applied: v${installedVersion}.`);
  } catch (error) {
    const previous = await readStatus();
    await writeStatus({ ...previous, applying: false, checkedAt: new Date().toISOString(), error: error instanceof Error ? error.message : String(error) });
    log(`Update not completed: ${error instanceof Error ? error.message : String(error)}.`);
  } finally {
    if (stashOid && !stashRestored) {
      const restored = await restoreUpdaterStash(stashOid, git);
      if (!restored) log(`Local changes remain preserved in Git stash (${stashOid}); resolve conflicts before dropping the stash.`);
    }
    applying = false;
  }
}
async function processRequest() {
  if (checking || applying || processingRequest || shuttingDown) return;
  processingRequest = true;
  try {
    const raw = await readFile(requestPath, "utf8");
    await unlink(requestPath).catch(() => undefined);
    const request = JSON.parse(raw) as { action?: string };
    if (request.action === "check") await checkForUpdates();
    if (request.action === "apply") await applyUpdate();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") log(`Request error: ${String(error)}`);
  } finally {
    processingRequest = false;
  }
}

const pm = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
const devServer = spawn(pm, ["exec", "next", "dev", "--hostname", "127.0.0.1"], { cwd, stdio: "inherit", shell: process.platform === "win32", windowsHide: true });
devServer.once("error", error => { log(`Could not start Next.js: ${error.message}`); process.exitCode = 1; });
const requestTimer = setInterval(() => void processRequest(), 1_000);
const checkTimer = setInterval(() => void checkForUpdates(), 60_000);
const initialCheck = setTimeout(() => void checkForUpdates(), 15_000);
function shutdown(signal: NodeJS.Signals) {
  if (shuttingDown) return;
  shuttingDown = true;
  clearInterval(requestTimer); clearInterval(checkTimer); clearTimeout(initialCheck);
  log(`Stopping local dev server (${signal}).`);
  if (devServer.pid) {
    if (process.platform === "win32") spawn("taskkill", ["/pid", String(devServer.pid), "/t", "/f"], { stdio: "ignore", windowsHide: true });
    else devServer.kill(signal);
  }
}
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
devServer.once("exit", code => { clearInterval(requestTimer); clearInterval(checkTimer); clearTimeout(initialCheck); process.exitCode = code ?? 0; });
