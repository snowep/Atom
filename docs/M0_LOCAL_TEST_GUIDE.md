# M0 — Local Windows Installation and Acceptance Test

A green GitHub Actions run does not replace installing and testing Atom on the user's own Windows machine.

## Obtain the installer

1. Open the successful Atom CI workflow run for the final chore/m0-foundation branch commit.
2. Download the atom-windows-installer artifact and extract it.
3. Confirm it contains Atom-Setup-v0.1.0.0.exe (or the version produced by the run).

Never use an installer from a failed or superseded workflow run.

## Install Atom

1. Run the installer.
2. Keep the default per-user installation path unless another location is required.
3. Complete installation.
4. Launch Atom from the desktop or Start Menu shortcut.
5. Confirm that Atom opens in the normal browser, not an embedded browser.

Expected application location: %LOCALAPPDATA%\Programs\Atom  
Expected persistent player data: %LOCALAPPDATA%\Atom\data\atom.db

## Verify the local application

With Atom running, open the address shown by the launcher. Confirm:

- /api/health reports status ok and database ok.
- /api/version reports the installed version and source commit.
- The root page loads in the normal browser.
- The database exists in the persistent data directory.
- The listener is bound to 127.0.0.1 and is not exposed to the local network.

You can run scripts/Test-Installed-Atom.ps1 from a PowerShell terminal in a repository checkout. It validates an installed copy without changing or updating it.

## Verify update notification behavior

1. Use Check for updates in Atom.
2. Confirm the app checks public GitHub main when internet access is available.
3. Confirm any notification provides information and GitHub links only.
4. Confirm no files are downloaded, no installation starts and Atom does not restart.
5. Optionally disconnect from the internet and repeat. An unavailable update check must not interrupt local gameplay or SQLite access.

## Verify restart and data preservation

1. Close the browser tab.
2. Run Stop Atom from the Start Menu.
3. Launch Atom again.
4. Confirm health and SQLite checks still pass.
5. Confirm the player database remains present.

## Verify uninstall behavior

1. Uninstall Atom from Windows Installed Apps or its Start Menu shortcut.
2. Confirm application files are removed.
3. Confirm the player database remains at %LOCALAPPDATA%\Atom\data\atom.db.

Ordinary uninstall must preserve player data.

## Acceptance record

M0 local acceptance is complete only after the user confirms:

- [ ] Installer completed successfully.
- [ ] Atom opened in the normal browser.
- [ ] Local health and SQLite checks passed.
- [ ] Update check behaved as notification-only.
- [ ] Offline GitHub check did not interrupt local gameplay.
- [ ] Stop/restart succeeded and player data remained.
- [ ] Uninstall preserved player data.

Do not report M0 complete until the user confirms this local test.


## Recorded user acceptance

**Status: Confirmed by the user on 2026-12-27.** The user reported that the Windows installer works correctly on their local machine. Automated CI separately verified install, browser launch, loopback binding, SQLite write/read across restart, uninstall, and save preservation.
