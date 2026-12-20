export type GitCommand = (args: string[]) => Promise<string>;

/**
 * Restore the exact stash created by the updater. Never use the ambient
 * stash@{0}: another local stash may have been added while an update ran.
 * A failed apply leaves the stash intact for manual recovery.
 */
export async function restoreUpdaterStash(stashOid: string, git: GitCommand): Promise<boolean> {
  if (!stashOid) return true;

  try {
    await git(["stash", "apply", "--index", stashOid]);
    const entries = (await git(["stash", "list", "--format=%H"])).split(/\r?\n/).filter(Boolean);
    const index = entries.indexOf(stashOid);
    if (index >= 0) await git(["stash", "drop", `stash@{${index}}`]);
    return true;
  } catch {
    return false;
  }
}
