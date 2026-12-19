# RuVibe F17 fixes

## Apply to your local checkout

The changes archive contains only changed and new files. Extract it to a temporary folder. Compare against your checkout and merge backend/ and frontend/ at the project root. Keep local secrets, .git and any newer edits. The full archive is a separate copy based on RuVibe-main(1).zip. No dependency or environment changes are required.

## Verify locally

1. From backend/ run `npm ci` and `npm test`. From frontend/ run `npm ci`, `npm test`, `npm run lint` and `npm run build`.
2. From backend/ run `node scripts/migrateMusicTextIndex.js --dry-run`. Verify the printed database name and the cluster selected by MONGO_URI privately. The script uses your shell environment or backend/.env. Do not share your connection string.
3. For a conflicting title and genre text index only, take a database backup and save the printed rollback definition. Test first on staging. During a maintenance window pause writers and other deployments. Run `node scripts/migrateMusicTextIndex.js --execute` once on the intended database. This drops and rebuilds the text index. Search can be unavailable during this operation. The script attempts to recreate the previous index if creation fails. If the process is interrupted, inspect the indexes before resuming. If the dry run says compliant, skip execution. If it finds an unexpected index, stop and inspect manually.
4. Repeat the dry run. Expect a compliant index with default_language none and language_override searchLanguage. Deployment alone does not migrate an existing index.
5. Deploy the backend. Check GET /api/health for dbConnected true. Run an authorized POST /api/playlists/sync and check the latest GET /api/playlists/sync-logs and GET /api/playlists/discover. Provider availability can still limit catalog coverage.
6. Test a real album, the same track saved to a playlist, a preview and a signed-in refresh. Check GET /api/auth/me after login. A guest 401 is expected. If two calls occur, compare timing and Initiator in DevTools. Do not share tokens or cookies.

## What changed

- The shared ID parser removes one application prefix while retaining internal underscores and hyphens. Saved album IDs with the legacy prefix resolve on read. Existing documents are not rewritten.
- New iTunes previews have their own ID namespace and lookup. Old global IDs without source or preview information are ambiguous. No guessing based solely on numeric IDs.
- A single fresh playlist skips the full catalog completeness check. Discovery and scheduled checks still check for missing collections.
- Express waits for MongoDB before opening its port. Startup fails if the database is unreachable.
- The migration refuses unexpected index shapes and attempts rollback on a failed rebuild.
- Guest auth remains cookie-based. No changes to UI or cookie policy.

## Verification in the review workspace

Backend Vitest 55 passed. Frontend Vitest 51 passed. Frontend lint and production build passed. Playback provider calls were mocked. A temporary MongoDB 7.0.14 instance reproduced the original error and passed migration, multilingual writes, text search and idempotency checks. To repeat the isolated test with a disposable MongoDB listening on localhost port 27841 run `node scripts/testLocalMusicIndex.cjs` from backend/. It uses its own random test database and removes its test collection. Startup and health were also checked locally. No Playwright suite, live external playback, production migration or deployment was performed.
