# DESK17 independent implementation — integration handoff

Repository: `school-health-hub/BOGUNON_DESK`
Branch: `feature/desk17-mobile-sync`
Approved base: `9a2654921c6a383b72addf2b55be6b31b1326534`

The completion verdict and validated source/evidence pins are in [RESULTS.md](RESULTS.md). This document is an integration-room handoff, not permission to merge or activate.

## Boundaries

- All changes are on the approved independent branch. No merge into another branch, frozen beta.18 change, Windows package, release, update distribution, production deployment or production database operation is authorized or performed.
- `desk17-sync-config.json` is absent by default. The example has `enabled:false`. Activation also requires a reviewed exact HTTPS Vercel Preview origin; production/custom origins and localhost are rejected by the production configuration parser. Localhost is injected only in the separate CI development Host. A present malformed/unreadable configuration or invalid requested activation fences legacy writes instead of silently downgrading; only absence or explicit enabled:false retains the previous path.
- AccountService remains responsible for authoritative user verification, token refresh, epoch checks and cancellation. Tokens never enter the production Renderer bridge. No new login implementation or shared cookie jar is introduced.
- Local calendar/tasks and Google Calendar retain their existing stores, IDs and explicit linking choices. Canonical online tasks have a separate panel; no implicit copying or migration occurs. No Modern Rose stylesheet, navigation, palette geometry or source-provider default is changed.

## Implemented contract

`electron-p0/main/work-items-http.ts` uses only `GET/POST /api/desktop/work-items`. Redirects, cookies, arbitrary paths and oversized responses are rejected. A complete, owner-validated snapshot replaces only the matching account/epoch cache; a failure preserves the last snapshot with a stale indicator. Duplicate IDs are rejected and deletion markers win before cache publication.

`work-items-service.ts` persists the exact mutation before sending through a separate AccountVault directory (`work-data/desk17-outbox/session.bin`). The existing vault requires Windows secure storage in production; there is no plaintext fallback. Its historical `sb-…-auth-token` entry-key format is reused solely as an encrypted owner-keyed outbox envelope, not as storage for another authentication token.

Operations retain one `operationId` and original body, including observed `expectedVersion`. Retry uses bounded exponential backoff (up to five minutes). The current UI requires an explicit owner-authorized retry after reconnect/restart; it never sends another account's queue automatically. A pending create blocks another create of the same kind with a different operation ID. Updates for a pending item are blocked. A 4xx rejection becomes a review-required conflict; retry never changes an update/delete into a create. Delete markers stop queued changes to deleted items.

Conflict resolution requires a fresh server snapshot and an explicit **server state wins** decision. An ambiguous pending write cannot be discarded through this action. Logout/account change aborts the authenticated request, clears canonical memory and leaves the encrypted old-owner queue quarantined for that owner's explicit future retry. Stale Renderer identities are rejected.

When enabled, the existing calendar bridge reads the new snapshot and maps writes to versioned mutations. Missing versions fail closed; no legacy fallback follows a server/schema/network error. The legacy calendar network partition also rejects direct non-GET requests while sync is enabled. Existing event metadata, links and reminders are preserved; task metadata, checklist ordering, links and reminders are preserved. New online tasks use the canonical other category and null for an empty memo; local Korean category labels are not sent as canonical enum values. Recurring/linked restricted event editing and recurring task editing remain read-only pending an approved scope policy.

## Mobile reference and remaining integration gate

- Mobile repository: `sungandi86-max/bogunon` (private).
- Product source: `c370957c376fc4c8e42c4a57e5829503dcec7e4c`.
- Documentation: `8407be7395b460177c9594e584c1492fd4b1b7dc`.
- [Approved connection proposal](https://github.com/sungandi86-max/bogunon/blob/8407be7395b460177c9594e584c1492fd4b1b7dc/docs/desk17/INTEGRATION-PROPOSAL.md).

The public DESK Actions runner has no private-mobile checkout credential. This work does not publish the private SQL candidate or mobile source, copy credentials between repositories, create a paid project, or substitute the public transport fixture for the mobile product. The saved Codex Cloud environment is runnable, but this session exposes environment listing rather than a Cloud command executor.

The actual mobile candidate schema/bundle functions, its legacy writers and recurrence generator, bearer/cookie separation, and real mobile product UI remain an activation gate. The candidate's existing legacy writers must not be treated as protected merely because the DESK egress fence passes.

The next integration step needs an approved private Cloud workspace that can read both pinned repositories and run Docker, Node and Electron/Xvfb. Use a new, unlinked disposable local Supabase stack in that workspace. Read the exact canonical-schema dependency list from the pinned mobile `docs/desk17/run-isolated-db.mjs`; apply those migrations and the pinned `sync-candidate.sql` with **real Supabase Auth**, without its PostgreSQL-only auth shim. Set only that stack's local `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `WORK_ITEM_SYNC_ENABLED=true` in the isolated mobile process. Do not load production environment files or run migrations against a hosted project.

Then run both actual products with fresh synthetic accounts/run IDs and repeat event/task CRUD, checklist/link/reminder preservation, completion/undo (including waiting-for-reply), concurrent edits, lost responses, offline reconnect, logout/account switch, quick-note exclusion, recurring-child rejection and deletion/receipt replay. Record canonical IDs/versions and clean up only the owned stack. This private-product procedure is documented for resumption; it has not been executed here.

## Reproduce independent verification

The branch-only workflow is [.github/workflows/desk17-mobile-sync.yml](../../.github/workflows/desk17-mobile-sync.yml). It never links Supabase or runs a deployment/package command. Node 24.22.3 and the committed package-lock are used; Supabase CLI is pinned to 2.109.1; action references are SHA-pinned.

On an approved Linux Cloud runner:

```sh
npm ci --no-audit --no-fund
npx tsc -p electron-p0/tsconfig.json --noEmit
npx tsc -p electron-p0/tsconfig.renderer.json
# Run the exact focused Vitest file list in the workflow.
npx vite build --config electron-p0/vite.config.ts
```

For the real local Auth/RLS/PostgREST/RPC **transport surrogate** test, follow the workflow's disposable-stack setup, compile the Main modules and `scripts/qa/desk17/vite.config.ts`, and run:

```sh
DESK17_SUPABASE_STATUS="$RUNNER_TEMP/desk17-supabase-status.json" \
  xvfb-run -a node scripts/qa/desk17/run-integration.mjs
```

`CI=true` and `RUNNER_TEMP` must belong to that disposable Linux runner. Do not set CI to bypass the Windows Storage Guardian. The transport fixture has an independently authored schema and does not test the private mobile schema. The development Host runs the actual AccountService, AccountVault, sync service, IPC handlers, calendar adapter and task panel. Its AES key is ephemeral for QA; this is not a Windows DPAPI restart qualification.

## Evidence, security and restore

The workflow uploads only synthetic screenshots, `results.json` and their SHA-256 manifest after success. The final original artifact files are also preserved under the evidence directory linked from RESULTS.md, so resumption does not depend on the expiring Actions artifact. Auth sessions, Supabase status JSON, signing keys, profiles, encrypted vaults, raw service logs and private mobile files are excluded. Session seed files are removed by the runner; the owned local stack is stopped in an `always()` cleanup step.

No credential scanner executable was available locally. Pattern inspection of authored/staged files and manual synthetic-data review are best effort, with residual scanner coverage risk. Public CI has no product secrets referenced by this workflow.

On this PC the source worktree is `C:\Users\보건실\.codex\worktrees\desk17-independent\BOGUNON_DESK`; the original active checkout and unrelated edits are untouched. The local Guardian snapshot script is under `E:\BOGUNON_DEV\qa-output\DESK17-INDEPENDENT-20261213`; it is diagnostic and not required to reproduce remote tests. C: has critically low free space and F: does not exist, so local heavy work remains held. Use the verified remote source and workflow rather than depending on this PC's caches. Receiving-PC credentials, Windows DPAPI, DPI and GUI have not been tested. No full cross-PC HANDOFF READY verdict is claimed.
