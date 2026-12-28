# M1 — Local Windows Update and Acceptance Test

This guide updates an existing M0 installation to the M1 development build. The update remains player-initiated: Atom never downloads or installs it automatically.

## Obtain the validated installer

1. Open the existing Atom installation.
2. Select **Check for updates**.
3. Wait until Atom reports that a validated Windows build is available.
4. Select **Open validated build and download installer artifact**.
5. On the GitHub Actions run page, download the `atom-windows-installer` artifact.
6. Extract the ZIP. Confirm it contains `Atom-Setup-v0.2.0.0.exe`.

If Atom reports that the main branch is ahead but CI has not passed, do not use an installer from an earlier run. Wait until a validated build is offered.

## Install the update

1. Close the Atom browser tab.
2. Run `Atom-Setup-v0.2.0.0.exe`.
3. Complete the installer.
4. Launch Atom from the existing Start Menu or desktop shortcut.

The installer replaces application/runtime/launcher files. It must preserve the separate player data directory and existing SQLite database.

## Verify the installed build

Open the local Atom application and confirm:

- `/api/health` reports status `ok` and database `ok`.
- `/api/version` reports version `v0.2.0.0` and the expected main-branch source commit.
- The application opens in the normal browser.
- The local server remains bound to `127.0.0.1`.
- Existing saved characters and inventory remain available.

## Verify M1 gameplay

1. Create a character and select each available martial path at least once.
2. Confirm path training, Hit Die, skills, saving throws and weapon proficiencies.
3. Load an existing character and verify attributes, derived stats and XP progress.
4. Add and equip armor, shield and a weapon. Confirm Armor Class updates.
5. Test a versatile weapon with one-handed and two-handed grip.
6. Test a thrown spear within and beyond its range.
7. Test a shortbow at normal range, long range and beyond maximum range.
8. Resolve ability checks, saving throws and attacks. Confirm roll details and histories persist after reload.
9. Apply damage/healing, use Short/Long Rest, and confirm health and conditions persist.
10. Stop and restart Atom. Confirm the character and history data remain.

## Verify update policy

- The update notification links to a successful main-branch CI build only.
- The player manually downloads and runs the installer.
- Atom does not automatically download, install, replace files, migrate the database or restart.
- If GitHub is unavailable, local gameplay and SQLite remain usable.

## Acceptance record

M1 local acceptance is complete only after the user confirms:

- [ ] The v0.2.0.0 installer installed successfully.
- [ ] The previous save data remained intact.
- [ ] Health, inventory, equipment and character progression loaded correctly.
- [ ] Dice, checks, attacks and histories worked.
- [ ] The weapon grip/range behavior worked.
- [ ] Stop/restart preserved the save data.
- [ ] Update checks did not interrupt offline gameplay or perform automatic updates.
