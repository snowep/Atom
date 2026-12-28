# M1 — Local Windows Update and Acceptance Test

This guide updates an existing M0/v0.2.0.0 installation to v0.2.1.0, then verifies the new in-client updater. The update remains player-initiated and uses the normal interactive Windows installer.

## Bootstrap the first update to v0.2.1.0

The existing v0.2.0.0 client predates the Download & Update button. Use its existing validated-build link to download the successful main-branch installer artifact and install v0.2.1.0 once. After that bootstrap, subsequent updates can be downloaded from inside Atom.

1. Open Atom v0.2.0.0 and select **Check for updates**.
2. Select the validated build link shown by the existing update notification.
3. On the successful main-branch CI run, download the `atom-windows-installer` artifact.
4. Extract the ZIP and run `Atom-Setup-v0.2.1.0.exe`.

Never use an artifact from a failed or superseded workflow run.

## Install the update

1. Close the Atom browser tab.
2. Run `Atom-Setup-v0.2.1.0.exe`.
3. Complete the installer.
4. Launch Atom from the existing Start Menu or desktop shortcut.

The installer replaces application/runtime/launcher files. It must preserve the separate player data directory and existing SQLite database.

## Verify the installed build

Open the local Atom application and confirm:

- `/api/health` reports status `ok` and database `ok`.
- `/api/version` reports version `v0.2.1.0` and the expected main-branch source commit.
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

## Verify Download & Update

1. Open **Check for updates**.
2. Confirm the available version is shown only after the matching main-branch build and installer artifact are validated.
3. Select **Download & Update**.
4. Confirm Atom reports download and SHA-256 verification progress.
5. Confirm the verified installer opens the standard interactive NSIS setup wizard.
6. Complete setup. Atom should stop the old process, preserve the data directory, replace app/runtime/launcher files, and reopen from the installer Finish page.
7. Reopen `/api/version` and confirm v0.2.1.0 or the newer version now installed.

- The client must reject an artifact with a mismatched size or digest and must not launch the installer.
- Atom does not perform silent installation, Git pulls, in-place executable replacement, or unattended restart.
- If GitHub is unavailable, local gameplay and SQLite remain usable.

## Acceptance record

M1 local acceptance is complete only after the user confirms:

- [ ] The v0.2.1.0 bootstrap installer installed successfully.
- [ ] The previous save data remained intact.
- [ ] Health, inventory, equipment and character progression loaded correctly.
- [ ] Dice, checks, attacks and histories worked.
- [ ] The weapon grip/range behavior worked.
- [ ] Stop/restart preserved the save data.
- [ ] Download & Update verified the artifact, launched the interactive installer, and preserved player saves.
- [ ] Offline update checks did not interrupt local gameplay.
