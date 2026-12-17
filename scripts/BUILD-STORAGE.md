# Local build storage

Run `powershell -NoProfile -File scripts/measure-storage.ps1` for a read-only snapshot. On Windows, set `BOGUNON_BUILD_ROOT` to an approved F: path and invoke the wrapper explicitly. Use `desktop` for a new desktop app, `asar` for a limited existing-runtime inspection, `gui` for single-browser Playwright, and `playwright` for multi-browser QA. Review active QA and updates before starting. CI retains its existing paths.

The guard rejects a regular directory in place of a required junction. Preserve its contents and review the exact path before migrating it. An older checkout without the wrapper needs separate review.

On Windows the guard warns below 20 GiB on C: and holds guarded workloads below 10 GiB on C: or 30 GiB on F:. Available RAM thresholds are provisional and apply per task:

| Operation | Minimum available RAM |
| --- | --- |
| Source editing, Git, static editing and normal use of an already-running app (including manual QA and Calendar API reads/writes) | No fixed minimum |
| New desktop app, TypeScript/lint, light unit tests, limited ASAR inspection using an existing runtime | 0.75 GiB |
| npm/pnpm install, single Vite/Next.js build | 1.0 GiB |
| New single-browser Playwright QA | 1.5 GiB |
| Firebase Emulator | 2.0 GiB |
| Rust/Cargo | 2.5 GiB |
| Multi-browser automation QA | 3.0 GiB |
| Full Electron/Tauri packaging | 4.0 GiB |

Hold only the affected task. Run heavy jobs sequentially and check actual RAM, commit limit, paging and system responsiveness. Stop the affected development workload safely if available RAM remains below 0.5 GiB or responsiveness severely degrades. Prefer authorized cloud builds when available. Keep large workloads and caches on F:, preserve existing caches and worktree-specific output paths, and leave school applications and paging settings alone.

The wrapper infers common tools or accepts `--task=<type>` before `--` for indirect commands. Unclassified commands retain the Rust threshold. `--heavy` explicitly selects packaging capacity.

```powershell
$guardian = './scripts/run-with-build-env.mjs'
node $guardian -- cargo check --manifest-path src-tauri/Cargo.toml
node --test scripts/build-environment.test.mjs
```

The Playwright wrapper separates browser downloads from per-run QA evidence. Local release collection uses an F: junction for `release-output`.

Guarded Windows Vite uses `F:\BOGUNON_DEV\build-cache\<worktree-id>\frontend\vite-cache`. Guardian validates the directory and passes `BOGUNON_VITE_CACHE_DIR` to the Vite child. The Vite config rejects missing, different, or redirected paths for guarded runs. CI and non-Windows sessions retain Vite defaults.

Keep the original `node_modules/.vite` directory in place, including Vitest metadata. No junction or cache copy is needed. Invoke the common wrapper from the new worktree root as shown above. That checkout's Vite config must consume the Guardian path. For rollback, revert the Phase 3 wrapper, build-environment and Vite config changes together. Both cache directories can be retained.

GC-09's direct npm commands can bypass the wrapper. Its root Vite config lacks the required cache hook, so guarded direct Vite fails closed. Electron native CLI packaging scripts expect crate-local Cargo outputs, and Electron Vite subconfig caches and custom QA evidence locations lack routing. Hold those local build or QA paths until their consumers are wired and verified.

## Cache review

Review one exact worktree and cache path at a time. Record its owner, age, size, actual target, Git status and evidence dependencies. Never traverse reparse points in a size survey. Only propose verified generated data after checking active readers and confirming the replacement build route. Keep installers, shared caches, profiles and QA evidence out of routine cleanup.

Deletion requires explicit approval for the reviewed absolute paths, then a fresh check of activity and path identity. This repository provides no automatic deletion command or scheduled job.
