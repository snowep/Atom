import { spawn } from "node:child_process";
import { promisify } from "node:util";
import { execFile as execFileCallback } from "node:child_process";

const execFile = promisify(execFileCallback);
const cwd = process.cwd();
const intervalMs = 60_000;
let checking = false;
let shuttingDown = false;

function log(message: string) {
  console.log(`[ATOM updater] ${message}`);
}

async function git(args: string[]) {
  const { stdout } = await execFile("git", args, {
    cwd,
    windowsHide: true,
    maxBuffer: 10 * 1024 * 1024,
  });
  return stdout.trim();
}

async function restoreLocalChanges(stashCreated: boolean) {
  if (!stashCreated) return;
  try {
    await git(["stash", "pop"]);
    log("Your local changes have been restored.");
  } catch {
    log("Could not reapply local changes cleanly. Your work remains saved in Git stash; resolve the conflict, then run git stash drop after verification.");
  }
}

async function checkAndPull() {
  if (checking || shuttingDown) return;
  checking = true;
  let stashCreated = false;
  let stashRestored = false;

  try {
    const branch = await git(["branch", "--show-current"]);
    if (!branch) {
      log("Automatic pull paused: HEAD is detached. Check out a local branch to enable updates.");
      return;
    }

    const status = await git(["status", "--porcelain"]);
    if (status.length > 0) {
      const previousStash = await git(["rev-parse", "--quiet", "--verify", "refs/stash"]).catch(() => "");
      await git(["stash", "push", "--include-untracked", "--message", "ATOM updater: preserve local work"]);
      const currentStash = await git(["rev-parse", "--quiet", "--verify", "refs/stash"]).catch(() => "");
      stashCreated = currentStash !== "" && currentStash !== previousStash;
      if (!stashCreated) {
        log("Local changes could not be stashed. Automatic pull skipped to protect your work.");
        return;
      }
      log("Temporarily stashed local tracked and untracked changes before checking GitHub.");
    }

    const previousHead = await git(["rev-parse", "HEAD"]);
    await git(["fetch", "--quiet", "origin", branch]);
    const remoteHead = await git(["rev-parse", "FETCH_HEAD"]);

    if (previousHead === remoteHead) {
      log(`Already up to date on ${branch} (${previousHead.slice(0, 7)}).`);
      await restoreLocalChanges(stashCreated);
      stashRestored = true;
      return;
    }

    const isFastForward = await execFile(
      "git",
      ["merge-base", "--is-ancestor", previousHead, remoteHead],
      { cwd, windowsHide: true },
    ).then(() => true).catch(() => false);

    if (!isFastForward) {
      log(`Local branch "${branch}" and origin/${branch} have diverged. No remote changes were applied.`);
      await restoreLocalChanges(stashCreated);
      stashRestored = true;
      return;
    }

    log(`GitHub branch "${branch}" has a newer commit (${remoteHead.slice(0, 7)}). Pulling with --ff-only…`);
    await git(["pull", "--ff-only", "origin", branch]);

    await restoreLocalChanges(stashCreated);
    stashRestored = true;

    const changedFiles = await git(["diff", "--name-only", previousHead, "HEAD"]);
    const dependencyFilesChanged = changedFiles
      .split("\n")
      .some((file) => file === "package.json" || file === "pnpm-lock.yaml");

    if (dependencyFilesChanged) {
      log("Dependency manifests changed. Installing dependencies…");
      const packageManager = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
      await new Promise<void>((resolve, reject) => {
        const install = spawn(packageManager, ["install", "--no-frozen-lockfile"], {
          cwd,
          stdio: "inherit",
          shell: process.platform === "win32",
          windowsHide: true,
        });
        install.once("error", reject);
        install.once("exit", (code) => code === 0 ? resolve() : reject(new Error(`pnpm install exited with code ${code}`)));
      });
    }

    log(`Updated ${branch} to ${(await git(["rev-parse", "--short", "HEAD"]))}. Next.js dev server will reload changed files automatically.`);
  } catch (error) {
    log(`Update check failed: ${error instanceof Error ? error.message : String(error)}. Will retry.`);
  } finally {
    if (stashCreated && !stashRestored) {
      await restoreLocalChanges(true);
    }
    checking = false;
  }
}

const packageManager = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
const devServer = spawn(packageManager, ["exec", "next", "dev"], {
  cwd,
  stdio: "inherit",
  shell: process.platform === "win32",
  windowsHide: true,
});

devServer.once("error", (error) => {
  log(`Could not start Next.js: ${error.message}`);
  process.exitCode = 1;
});

const interval = setInterval(() => void checkAndPull(), intervalMs);
const initialCheck = setTimeout(() => void checkAndPull(), 15_000);

function shutdown(signal: NodeJS.Signals) {
  if (shuttingDown) return;
  shuttingDown = true;
  clearInterval(interval);
  clearTimeout(initialCheck);
  log(`Stopping local dev server (${signal}).`);
  if (devServer.pid) {
    if (process.platform === "win32") {
      spawn("taskkill", ["/pid", String(devServer.pid), "/t", "/f"], { stdio: "ignore", windowsHide: true });
    } else {
      devServer.kill(signal);
    }
  }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
devServer.once("exit", (code) => {
  clearInterval(interval);
  clearTimeout(initialCheck);
  process.exitCode = code ?? 0;
});
