# Local build storage

Run `pwsh -NoProfile -File scripts/measure-storage.ps1` for a read-only snapshot. On Windows, use the guarded npm scripts or `node scripts/run-with-build-env.mjs -- cargo check --manifest-path src-tauri/Cargo.toml`. For single-browser QA use the `gui` task. Review active QA and updates before starting. CI retains its existing paths.

The guard rejects a regular directory in place of a required junction. Preserve its contents and review the exact path before migrating it. An older checkout without the wrapper needs separate review.

On Windows the guard warns below 20 GiB on C: and holds guarded workloads below 10 GiB on C: or 30 GiB on F:. Available RAM thresholds are provisional and apply per task:

| Task | GiB |
|---|---:|
| Source editing and Git | No fixed minimum |
| Static HTML/CSS/JavaScript (`static`) | 0.5 |
| Dependency installation (`install`), TypeScript/lint (`check`), light unit tests (`unit`) | 1.0 |
| Next.js/Vite builds (`frontend`), single-browser GUI QA (`gui`) | 1.5 |
| Firebase Emulator (`firebase`) | 2.0 |
| Rust/Cargo (`rust`) | 2.5 |
| Multi-browser Playwright (`playwright`) | 3.0 |
| Electron/Tauri packaging (`package`) | 4.0 |

Hold only the affected task. Run heavy jobs sequentially and check actual RAM, commit limit, paging and system responsiveness. Stop the affected development workload safely if available RAM remains below 0.5 GiB or responsiveness severely degrades. Prefer authorized cloud builds when available. Keep large workloads and caches on F:, preserve existing caches and worktree-specific output paths, and leave school applications and paging settings alone.

From a legacy checkout, invoke the common wrapper by absolute path. It infers common tools or accepts `--task=<type>` before `--` for indirect commands. Unclassified commands retain the Rust threshold. `--heavy` explicitly selects packaging capacity.

```powershell
$guardian = Resolve-Path ./scripts/run-with-build-env.mjs
node $guardian -- cargo check --manifest-path src-tauri/Cargo.toml
node $guardian -- tauri build
node $guardian -- vite build
node $guardian --heavy -- electron-builder --config electron-p0/builder.json --win portable --publish never
node $guardian -- playwright install
node $guardian -- playwright test --config electron-p0/playwright.config.ts
```

The Playwright wrapper separates browser downloads from per-run QA evidence. Local release collection uses an F: junction for `release-output`.

Guarded Windows Vite uses `F:\BOGUNON_DEV\build-cache\<worktree-id>\frontend\vite-cache`. Guardian validates the directory and passes `BOGUNON_VITE_CACHE_DIR` to the Vite child. The Vite config rejects missing, different, or redirected paths for guarded runs. CI and non-Windows sessions retain Vite defaults.

Keep the original `node_modules/.vite` directory in place, including Vitest metadata. No junction or cache copy is needed. Invoke the common wrapper from the new worktree root as shown above. That checkout's Vite config must consume the Guardian path. For rollback, revert the Phase 3 wrapper, build-environment and Vite config changes together. Both cache directories can be retained.

Direct tools, package installation and arbitrary nested npm/PowerShell scripts can bypass the wrapper. A legacy checkout's build hooks, custom configs and separate QA scripts require individual review. Electron subconfig caches and custom QA evidence locations are outside this routing.

## Cache review

Review one exact worktree and cache path at a time. Record its owner, age, size, actual target, Git status and evidence dependencies. Never traverse reparse points in a size survey. Only propose verified generated data after checking active readers and confirming the replacement build route. Keep installers, shared caches, profiles and QA evidence out of routine cleanup.

Deletion requires explicit approval for the reviewed absolute paths, then a fresh check of activity and path identity. This repository provides no automatic deletion command or scheduled job.
