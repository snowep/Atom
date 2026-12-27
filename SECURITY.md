# Security Policy

## Reporting

Do not publish exploitable details in a public issue. Use GitHub's private vulnerability reporting when enabled, or contact the repository owner privately.

## Local application security

- Bind the local server to 127.0.0.1 only.
- Never expose the game server on all network interfaces by default.
- Keep saves, logs, and configuration outside the Git working tree.
- Validate API input at the server boundary.
- Treat dialogue, NPC text, and imported save content as untrusted.
- The game engine owns authoritative outcomes.
- Update checks are read-only and never execute downloaded content.
