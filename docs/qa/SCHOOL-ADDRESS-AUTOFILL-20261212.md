# School address autofill — source integration

Base product: `291d2de906b5930302a1d0c748f71d6ef8ddb9f4`.
Branch: `codex/school-address-autofill-20261212`.

## Contract

- Applying a BOGUNON account school, reapplying that school, and selecting a NEIS search result use the same `SchoolProfileStore.save` path.
- After the school is saved, Main fills empty school-network and external/eVPN addresses from each environment's own registered proposals. It does not infer one environment from the other.
- Only proposals marked `official-source-reviewed` are eligible for automatic filling. Missing or unconfirmed mappings remain empty; explicit manual address review remains available.
- Existing nonempty addresses, eVPN entry URL, active environment, shortcut preferences, drafts, templates and other modules are preserved. Reapplying complete settings does not rewrite the admin document.
- Applying a different school does not overwrite the previous office's addresses. Both account and NEIS application flows warn that preserved addresses may belong to the previous office.
- School and admin persistence are separate operations. If school persistence succeeds but address persistence fails, the school remains saved and the response reports `addressDefaults: failed`. The UI shows partial completion; school reapplication retries missing addresses. Recovered admin storage remains read-only, and stale revisions cannot replace concurrent edits.

## URL provenance and environments

The [official Seoul EVPN page](https://evpn.sen.go.kr/custom/index.html), observed on 2026-12-12, links to:

| Service | Official destination |
| --- | --- |
| Portal | `https://sen.eduptl.kr/` |
| NEIS | `https://sen.neis.go.kr/` |
| K-Edufine | `https://klef.sen.go.kr/keris_ui/main.do` |
| EVPN entry | `https://evpn.sen.go.kr/` (official landing page above) |

The official page states that installation, execution and VPN connection must all be Yes before opening the internal services from outside. Seoul uses the same listed service destinations after VPN connection; that is not a rule imposed on other offices. The implementation reads separate environment mappings, tested with intentionally distinct school and remote proposals. No VPN login, certificate operation or automatic session extension is added.

Existing metadata for other offices is preserved. Only mappings already carrying official-review provenance are eligible; this change does not claim all 17 offices have verified complete defaults.

## Local validation and reproducibility

- Renderer TypeScript: PASS.
- Main TypeScript: previous PASS reused; the finalization changes URL metadata, notices and test coverage, not Main API types.
- Related Electron contract/UI regression: **58 PASS / 0 FAIL**, six files.
- `git diff --check`: PASS.
- Tests cover both application entry points, an already-applied school, custom address preservation, reapplication, distinct environment mappings, unconfirmed mappings, synthetic draft/preferences preservation, actual admin write failure followed by retry, read-only recovery and concurrent revision conflicts.
- Tests use synthetic stores under an isolated temporary QA directory. No actual user storage, OAuth vault, cookies or Finance data is read or written.
- Existing dependencies are reused without installation or version changes. Verified lockfile/runtime versions: Node 22.23.3, Vitest 5.0.1, TypeScript 6.0.3, React/React DOM 19.3.0, lucide-react 1.46.0, Supabase JS 2.117.2. External local test configs resolve these packages without adding machine paths to this repository.

With repository dependencies available, related suite selection:

```sh
npx vitest run electron-p0/tests/school-address-defaults.test.ts electron-p0/tests/school-portal-wiring.test.ts electron-p0/tests/account.test.ts electron-p0/tests/account-ui.test.tsx electron-p0/tests/school-shortcuts.test.tsx electron-p0/tests/compact-school-launcher.test.tsx --no-file-parallelism --maxWorkers=1
npx tsc -p electron-p0/tsconfig.renderer.json
git diff --check
```

## Integration limits

The installed Rose Final remains unchanged and does not contain this fix. No local product build, Cloud packaging, release, installer modification or GUI claim for this new source is made. Computer-use policy was not bypassed. Rose/Compact Launcher styling, approved OAuth settings and SIGNAGE are unchanged.

Next: perform the separately approved design changes on their own branch, integrate the verified sources, then package once. A later candidate must verify school reapplication and defaults persistence in an isolated Windows profile, both account connections, and preservation of custom addresses. School-network authentication remains a school-PC check.

Local raw logs are retained on the authoring PC and are not uploaded. This tracked summary, source and synthetic tests are sufficient for reproducing source validation; it does not claim a cross-PC restore or packaged GUI pass. Before public push, inspect the complete staged diff for credentials, private keys, tokens, personal records and local-user paths. Dedicated secret-scanner availability and scan results are recorded in the completion report; absence of a scanner is a residual limitation.
