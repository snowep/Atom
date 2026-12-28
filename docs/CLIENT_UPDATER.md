# Atom — Client Installer Updater

## Distribution model

The main-branch CI workflow publishes the validated, versioned Windows installer and an integrity manifest to the generated public `installer-downloads` branch. This is a distribution branch, not an application source branch; CI replaces its contents only after all required main-branch checks pass.

The branch contains only:
- `Atom-Setup-vW.X.Y.Z.exe`
- `installer-manifest.json`

The manifest records the application version, exact main source commit, expected installer filename, SHA-256 digest and byte size. The client does not use the GitHub Actions artifact ZIP endpoint, require a signed-in GitHub session, or contain a GitHub token. The binary is served from `raw.githubusercontent.com`.

## Trust and integrity flow

1. Query GitHub for the current `main` commit.
2. Find a completed successful push CI run for that exact commit.
3. Read the public installer manifest from the generated distribution branch.
4. Require the manifest source SHA and application version to match main; validate the exact filename, a 64-character SHA-256 digest and a bounded positive byte size.
5. Download the versioned EXE directly from the public raw-file endpoint.
6. Stream the response into a bounded buffer. Reject missing, short or oversized downloads.
7. Require a Windows executable `MZ` header and verify its SHA-256 against the manifest.
8. Write the verified bytes to a unique local temporary directory and launch the existing interactive NSIS installer.

The installer is never launched on any metadata, size, file-type or digest mismatch.

The installer branch is populated only after dependency/security/database checks, the production build, Chromium E2E and the Windows installer smoke test all pass. The final main CI gate also requires the publication job and verifies that the public manifest and EXE can be fetched anonymously and match their SHA-256 and byte size.

## Installation behavior

The user explicitly chooses **Download & Update**. Atom downloads and verifies the installer, then starts the standard interactive NSIS wizard. The installer stops the old local server, replaces only app/runtime/launcher directories, and preserves the separate SQLite data directory. Completing the installer starts the new Atom process.

No Git pull, silent installation, in-place executable overwrite or client-supplied installer URL is used.

## Local request security

The POST endpoint requires a same-origin request from the loopback host (`127.0.0.1`, `localhost`, or `::1`). The browser cannot supply a URL, source commit, SHA, version or filesystem path. The server discovers these from GitHub and validates them before writing any executable.

The installer endpoint is Windows-only. Other platforms continue to receive update notifications but cannot invoke the Windows installer launcher.

## Bootstrap limitation

The v0.2.0.0 client predates this feature and cannot self-update through a button it does not contain. Its first upgrade to v0.2.1.0 must be made manually using the already validated main CI installer artifact. Once v0.2.1.0 is installed, future upgrades can be started directly inside Atom.

## Verification

Unit tests cover exact source commit/run validation, public manifest matching, malformed digests, invalid sizes, MZ validation and tampered-download rejection before launch. Playwright verifies the Download & Update UI/API handoff. The main CI publish job verifies public raw-file retrieval and SHA-256 anonymously.
