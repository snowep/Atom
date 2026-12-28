# Atom v0.2.1.0 — Direct Client Updater

**Build channel:** Development  
**Version:** v0.2.1.0  
**Milestone:** M1 follow-up  
**Data compatibility:** In-place installer upgrades preserve the local player data directory.

## Included

- A Download & Update action in the Atom client.
- Exact-build selection: the client offers an installer only when the current main commit has a successful CI run and its unexpired Windows artifact includes a SHA-256 digest.
- Server-side artifact download and strict size/SHA-256 checks.
- Safe ZIP extraction and validation of the expected installer file before launch.
- The standard interactive Windows installer wizard; its upgrade process replaces app files and preserves player data.

## First update from v0.2.0.0

The existing v0.2.0.0 client predates the new button. Use its existing validated-build link to download the successful main-branch `atom-windows-installer` artifact and install v0.2.1.0 once. After that, future updates can be started from Atom's Download & Update button.

## Update behavior

The update is user-initiated, not silent. Atom does not trust artifact IDs, URLs or checksums from the browser. The local server rediscovers the exact successful main workflow artifact before downloading it. A byte-length or SHA-256 mismatch blocks extraction and installer launch.
