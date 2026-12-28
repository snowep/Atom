# Atom — Client Installer Updater

## Scope

The packaged Windows client can download and install a new Atom build directly from its **Download & Update** action. The UI never accepts an artifact ID, URL, or digest from client input. The local Node.js server rediscovers the latest release candidate from the public repository before every download.

## Trust and integrity flow

1. Query GitHub for the current `main` commit.
2. Find the successful `push` workflow run for that exact commit.
3. Read the `atom-windows-installer` artifact from that exact workflow run.
4. Require the artifact to be unexpired, within the size limit, and to have a SHA-256 digest supplied by the GitHub Actions artifacts API.
5. Download the artifact ZIP on the local server.
6. Verify its exact byte length and SHA-256 digest before extraction.
7. Extract using the Windows .NET ZIP API, which rejects path traversal entries.
8. Require the archive to contain exactly the expected `Atom-Setup-v{version}.exe` file.
9. Launch the installer as a detached interactive Windows process.

The downloaded archive is rejected on any size, digest, archive-shape or expected-filename mismatch. The installer is not launched on verification failure.

GitHub's artifacts API permits unauthenticated access to public repository artifacts. No GitHub token or account credential is required. See https://docs.github.com/en/rest/actions/artifacts.

## Installation behavior

The installer keeps its normal interactive setup wizard. Its existing upgrade path stops the old local server, replaces only application/runtime/launcher directories, and keeps the SQLite data directory separate. The installer's finish page starts Atom again after the user completes setup.

The client does not silently install an update. The user initiates the download, sees integrity-check progress, and completes the Windows setup wizard. No Git pull, in-place executable overwrite or database migration is performed by the running application process.

## Local request security

The installation POST endpoint requires a same-origin request from the local loopback host (`127.0.0.1`, `localhost`, or `::1`). The client cannot submit arbitrary download URLs, workflow IDs, artifact IDs, file paths or checksums.

The installer endpoint is Windows-only. Other platforms continue to receive update notifications but cannot invoke the Windows installer launcher.

## Verification

Unit tests cover exact successful workflow/artifact selection, expired or malformed-digest artifacts, valid archive digest and byte-length verification, tampered archive rejection before extraction or launch, missing artifacts and non-Windows rejection. Playwright verifies the Download & Update UI action and API handoff. Windows CI verifies the actual ZIP extraction path.


## Bootstrap limitation

The v0.2.0.0 client was built before the Download & Update UI and service existed. It cannot self-update through a feature it does not contain. Its first upgrade to v0.2.1.0 must be installed from the successful GitHub Actions installer artifact. Once v0.2.1.0 is installed, subsequent updates use the direct client flow.
