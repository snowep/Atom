import { spawn } from "node:child_process";
import { promisify } from "node:util";
import { execFile as execFileCallback } from "node:child_process";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";

const execFile = promisify(execFileCallback);
const cwd = process.cwd();
const localDir = join(cwd, ".local");
const statusPath = join(localDir, "update-status.json");
const requestPath = join(localDir, "update-request.json");
type Change = { category: string; title: string; description: string };
type Status = { available: boolean; currentVersion: string; targetVersion: string; targetCommit: string; changelog: Change[]; checkedAt: string; applying: boolean; appliedVersion?: string; error?: string; blockedReason?: string };
let checking = false;
let applying = false;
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
function parseReleaseNotes(markdown: string, version: string): Change[] {
  const lines = markdown.split(/\r?\n/);
  const start = lines.findIndex(line => line.trim() === `## [${version}]`);
  if (start < 0) return [];
  const changes: Change[] = [];
  let category = "Player update";
  for (const line of lines.slice(start + 1)) {
    if (/^## \[/.test(line.trim())) break;
    const heading = line.match(/^###\s+(.+)$/);
    if (heading) { category = heading[1].trim(); continue; }
    const bullet = line.match(/^\s*[-*]\s+(.+)$/);
    if (!bullet) continue;
    const text = bullet[1].trim();
    const detail = text.match(/^\*\*(.+?)\*\*\s*[—:]\s*(.+)$/);
    changes.push({
      category,
      title: detail?.[1] ?? text,
      description: detail?.[2] ?? "See the release notes for details.",
    });
  }
  return changes;
}
function isGreaterVersion(next: string, current: string): boolean {
  const parse = (value: string) => value.match(/^(\d+)\.(\d+)\.(\d+)$/)?.slice(1).map(Number);
  const a = parse(next);
  const b = parse(current);
  if (!a || !b) return false;
  for (let index = 0; index < 3; index += 1) {
    if (a[index] > b[index]) return true;
    if (a[index] < b[index]) return false;
  }
  return false;
}
async function restoreStash(created: boolean) {
  if (!created) return true;
  try { await git(["stash", "pop"]); log("Local changes restored."); return true; }
  catch { log("Local changes remain preserved in Git stash; resolve conflicts before dropping the stash."); return false; }
}
async function checkForUpdates() {
  if (checking || applying || shuttingDown) return;
  checking = true;
  try {
    const branch = await git(["branch", "--show-current"]);
    if (!branch) throw new Error("Check out a local branch before using the updater.");
    const localPackage = JSON.parse(await readFile(join(cwd, "package.json"), "utf8")) as { version?: string };
    const currentVersion = localPackage.version ?? "0.0.0";
    await git(["fetch", "--quiet", "origin", branch]);
    const target = await git(["rev-parse", "FETCH_HEAD"]);
    const count = Number(await git(["rev-list", "--count", `HEAD..${target}`]));
    const targetPackage = JSON.parse(await git(["show", `${target}:package.json`])) as { version?: string };
    const targetVersion = targetPackage.version ?? "0.0.0";
    const releaseNotes = await git(["show", `${target}:CHANGELOG.md`]).catch(() => "");
    const changelog = parseReleaseNotes(releaseNotes, targetVersion);
    const fastForward = count === 0 || await execFile("git", ["merge-base", "--is-ancestor", "HEAD", target], { cwd, windowsHide: true }).then(() => true).catch(() => false);
    const previous = await readStatus();
    let blockedReason: string | undefined;
    if (!fastForward) blockedReason = "Local and GitHub branches have diverged. Update is blocked to protect local history.";
    else if (count > 0 && !isGreaterVersion(targetVersion, currentVersion)) blockedReason = "This build contains changes but its app version was not increased. The update is blocked until a new semantic version is published.";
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
    await writeStatus({ ...previous, checkedAt: new Date().toISOString(), applying: false, error: error instanceof Error ? error.message : String(error) });
    log(`Update check failed: ${error instanceof Error ? error.message : String(error)}.`);
  } finally { checking = false; }
}
async function applyUpdate() {
  if (applying || checking || shuttingDown) return;
  applying = true;
  let stashCreated = false;
  let stashRestored = false;
  try {
    const available = await readStatus();
    if (!available.available) { log("No update is available."); return; }
    if (available.blockedReason) throw new Error(available.blockedReason);
    const branch = await git(["branch", "--show-current"]);
    const previousHead = await git(["rev-parse", "HEAD"]);
    if (await git(["status", "--porcelain"])) {
      const oldStash = await git(["rev-parse", "--quiet", "--verify", "refs/stash"]).catch(() => "");
      await git(["stash", "push", "--include-untracked", "--message", "ATOM updater: preserve local work"]);
      const newStash = await git(["rev-parse", "--quiet", "--verify", "refs/stash"]).catch(() => "");
      stashCreated = Boolean(newStash && newStash !== oldStash);
      if (!stashCreated) throw new Error("Could not safely stash local changes; update cancelled.");
    }
    await git(["fetch", "--quiet", "origin", branch]);
    const remoteHead = await git(["rev-parse", "FETCH_HEAD"]);
    if (remoteHead !== available.targetCommit) {
      await writeStatus({ ...available, available: false, targetCommit: "", changelog: [], applying: false, checkedAt: new Date().toISOString(), error: "GitHub changed after you reviewed the changelog. Check again to review the newer update." });
      return;
    }
    const fastForward = await execFile("git", ["merge-base", "--is-ancestor", previousHead, remoteHead], { cwd, windowsHide: true }).then(() => true).catch(() => false);
    if (!fastForward) throw new Error("Branches diverged while waiting for approval; no remote changes applied.");
    await writeStatus({ ...available, applying: true, error: undefined });
    await git(["merge", "--ff-only", available.targetCommit]);
    const restored = await restoreStash(stashCreated);
    stashRestored = true;
    const changed = await git(["diff", "--name-only", previousHead, "HEAD"]);
    if (changed.split("\n").some(file => file === "package.json" || file === "pnpm-lock.yaml")) {
      const pm = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
      await new Promise<void>((resolve, reject) => {
        const child = spawn(pm, ["install", "--no-frozen-lockfile"], { cwd, stdio: "inherit", shell: process.platform === "win32", windowsHide: true });
        child.once("error", reject);
        child.once("exit", code => code === 0 ? resolve() : reject(new Error(`pnpm install exited with code ${code}`)));
      });
    }
    const installedPackage = JSON.parse(await readFile(join(cwd, "package.json"), "utf8")) as { version?: string };
    const installedVersion = installedPackage.version ?? available.targetVersion;
    const revision = await git(["rev-parse", "HEAD"]);
    await writeStatus({ available: false, currentVersion: installedVersion, targetVersion: installedVersion, targetCommit: revision, changelog: [], checkedAt: new Date().toISOString(), applying: false, appliedVersion: installedVersion, ...(!restored ? { error: "Update installed, but local changes remain in Git stash and need manual recovery." } : {}) });
    log(`Update applied: v${installedVersion}.`);
  } catch (error) {
    const previous = await readStatus();
    await writeStatus({ ...previous, applying: false, checkedAt: new Date().toISOString(), error: error instanceof Error ? error.message : String(error) });
    log(`Update not completed: ${error instanceof Error ? error.message : String(error)}.`);
  } finally {
    if (stashCreated && !stashRestored) await restoreStash(true);
    applying = false;
  }
}
async function processRequest() {
  if (checking || applying || shuttingDown) return;
  try {
    const raw = await readFile(requestPath, "utf8");
    await unlink(requestPath).catch(() => undefined);
    const request = JSON.parse(raw) as { action?: string };
    if (request.action === "check") await checkForUpdates();
    if (request.action === "apply") await applyUpdate();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") log(`Request error: ${String(error)}`);
  }
}

const pm = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
const devServer = spawn(pm, ["exec", "next", "dev"], { cwd, stdio: "inherit", shell: process.platform === "win32", windowsHide: true });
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
