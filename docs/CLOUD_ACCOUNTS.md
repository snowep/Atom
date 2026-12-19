# Cloud accounts and character saves

The game remains playable in local solo mode without an account. Local saves continue to use `data/jianghu.db`; the cloud account service uses a separate PostgreSQL database and never reads or exposes the local SQLite file.

## Configure Google sign-in

1. Create a Google OAuth web client in Google Cloud Console.
2. Add this authorized redirect URI:

   `http://localhost:3000/api/auth/callback/google`

3. Copy `.env.example` to `.env.local`.
4. Set `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` to the values from Google Cloud.
5. Generate an application secret with `openssl rand -base64 32` and set `AUTH_SECRET`.

## Configure the cloud database

1. Create a PostgreSQL database for account and shared-world data.
2. Set `AUTH_DRIZZLE_URL` to its connection string.
3. Run `pnpm db:migrate:cloud`.
4. Restart the application.

Do not point `AUTH_DRIZZLE_URL` at the local SQLite file. The two persistence systems are intentionally separate.

## Cloud character saves

- Sign in with Google from the game header.
- Select **Upload save** to create a cloud copy, then **Sync cloud** to update it.
- Cloud records are scoped to the authenticated user.
- Each update requires the expected revision. A stale revision returns HTTP 409 rather than silently overwriting a newer save.
- Cloud payloads use canonical JSON and SHA-256 integrity checks.
- Local solo progress remains available if the cloud service is not configured or unavailable.

The cloud character API is the account-save foundation. Shared campaigns, party membership, invitations, presence, and server-authoritative multiplayer actions are separate M3 tasks.
