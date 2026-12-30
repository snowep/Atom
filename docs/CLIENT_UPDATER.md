# Atom — Client Installer Updater

## Distribution model

The main-branch CI workflow publishes the validated, versioned Windows installer and an integrity manifest to the generated public `installer-downloads` branch. This is a distribution branch, not an application source branch; CI replaces its contents only after all required main-branch checks pass.

The branch contains only:
- `Atom-Setup-vW.X.Y.Z.exe`
- `installer-manifest.json`

The manifest records the application version, exact main source commit, expected installer filename, SHA-256 digest and byte size. The client does not use the GitHub Actions artifact ZIP endpoint, require a signed-in GitHub session, or contain a GitHub token. The binary is served from `raw.githubusercontent.com`.

## Trust and integrity flow

1. Read the public `installer-manifest.json` from the generated `installer-downloads` branch. This manifest is the release catalogue; ordinary commits to `main` do not make an already-published installer disappear.
2. Validate the manifest's four-part application version, source commit, exact versioned filename, SHA-256 digest and bounded positive byte size.
3. Compare the manifest version with the installed application version. A newer source commit without a newer published installer does not imply a release is available.
4. Find a completed successful push CI run for the manifest's own `sourceCommit`. The current `main` SHA is displayed for diagnostics but is not used as a substitute release identifier.
5. Download the versioned EXE directly from the public raw-file endpoint. The client does not use the GitHub Actions artifact ZIP endpoint, require a signed-in GitHub session, or contain a GitHub token.
6. Stream the response into a bounded buffer. Reject missing, short or oversized downloads.
7. Require a Windows executable `MZ` header and verify its SHA-256 against the public manifest.
8. Verify the executable's Windows Authenticode signature. The client requires a valid trusted code-signing chain and, when the installed build contains the release thumbprint, requires an exact signer-thumbprint match.
9. Save the complete verified installer to a unique temporary file under `%USERPROFILE%\\Downloads\\Atom`, then replace the versioned destination in a single rename operation. The previous installer is not deleted before replacement succeeds.
10. Launch the verified EXE directly as a visible Windows process. A successful response is returned only after Windows confirms that the installer process spawned.

The SHA-256 digest protects against accidental corruption and mismatched downloads. Authenticode supplies the separate code-signing trust check: an attacker who can rewrite the distribution branch cannot produce a valid signature from Atom's release certificate without the certificate's private key. A failed signature, publisher, metadata, size, file-type or digest check prevents the installer from being saved or launched.

## Release signing configuration

Configure these repository-level GitHub Actions settings before publishing the next versioned release:

- Secret `ATOM_CODESIGN_PFX_BASE64`: the base64-encoded PKCS#12 code-signing certificate.
- Secret `ATOM_CODESIGN_PFX_PASSWORD`: the certificate password.
- Variable `ATOM_CODESIGN_CERT_THUMBPRINT`: the certificate's 40-character SHA-1 thumbprint.

The Windows installer build embeds the configured thumbprint. The release workflow checks that the PFX contains that same certificate, signs the installer with SHA-256 and a trusted RFC 3161 timestamp, verifies the signature, and only then makes the signed artifact available to the publishing job. The required CI gate fails a versioned release if signing cannot complete. Pull-request and non-release CI runs do not need access to the signing certificate.

Older installations without a compiled thumbprint still require a valid trusted Authenticode signature during the transition; newer builds additionally pin the expected Atom certificate thumbprint.

## Installation behavior

The user explicitly chooses **Download & Update**. Atom downloads and verifies the installer, saves it into the user's Downloads folder, then starts the standard interactive NSIS wizard. The installer stops the old local server, replaces only app/runtime/launcher directories, and preserves the separate SQLite data directory. Completing the installer starts the new Atom process.

No Git pull, silent installation, in-place executable overwrite or client-supplied installer URL is used.

## Local request security

The POST endpoint requires a same-origin request from the loopback host (`127.0.0.1`, `localhost`, or `::1`). IPv6 loopback hostnames are normalized before validation. The browser cannot supply a URL, source commit, SHA, version or filesystem path. The server discovers these from GitHub and validates them before writing any executable.

The installer endpoint is Windows-only. Other platforms continue to receive update notifications but cannot invoke the Windows installer launcher.

## Bootstrap limitation

The v0.2.0.0 client predates this feature and cannot self-update through a button it does not contain. Its first upgrade to v0.2.1.0 must be made manually using the already validated main CI installer artifact. Once v0.2.1.0 is installed, future upgrades can be started directly inside Atom.

The v0.2.1.0 updater build had two user-visible limitations: its installer was placed in a temporary directory rather than Downloads, and its success response confirmed only that PowerShell had started, not that the NSIS executable itself had spawned. v0.3.0.1 corrects both behaviors. A v0.2.1.0 installation must first be manually bootstrapped to v0.3.0.1; the corrected self-updater can then handle subsequent updates.

## Diagnostics

The update panel displays the installed version, its short source commit, and the latest main-branch commit. GitHub API failures, rate limits, timeouts, missing successful CI runs, and installer-manifest mismatches are reported separately. This makes it possible to distinguish a stale installed build from a temporary GitHub lookup failure.

## Verification

Unit tests cover exact source commit/run validation, public manifest matching, malformed digests, invalid sizes, MZ validation, tampered-download rejection, persistent Downloads-folder writes, and loopback request security. Playwright verifies the Download & Update UI/API handoff and displays the saved installer path. Main CI verifies Windows installer installation and persistence, then publishes and anonymously verifies the public raw-file manifest and EXE.
