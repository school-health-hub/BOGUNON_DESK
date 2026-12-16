# BETA25-FINAL-WINDOWS-GUI-01

Status: **FAIL — packaging remains HOLD.** One P1 full-quit defect is confirmed on both baseline and candidate. No product fix was performed. Technical zero-new-failure results are preserved, but they do not override this actual GUI failure.

## Frozen inputs

- Product: `0e71b176f59f31851f813c8ce1b29eef5ce4071f`.
- Input QA: `0f7e93c8201be2d0d73f544af305c36bb70420ff`.
- Electron beta.24 baseline: `e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6`.
- Execution QA branch: `codex/beta25-final-windows-gui01-20261217`.
- No product change, official beta.25 approval, installation, packaging, main merge, Release, feed change, or operational AI/authentication is authorized by this report.

## Environment and limits

Actual Electron is launched with Chromium sandbox enabled on the standard public GitHub Actions `windows-2025` runner: Windows Server 2025 Datacenter, build 26100, x64, single 1024x768 virtual display at scale factor 1. Node is pinned to 24.22.1; Electron is 45.2.1. This is not Windows 11 physical-device verification. Main/Renderer screenshots and actual OS desktop screenshots are retained separately.

Local C: started with approximately 7.57 GB free. No local dependency installation, build, app launch, app shutdown, installation, or profile change was performed. New local QA evidence is kept on E:. An earlier explicit local computer-use policy denial was reused rather than retried or bypassed. CI is a separate user-approved Windows environment.

No cache/artifact upload or paid/larger runner was configured. Generated records, images, and JSON are recovered from logs using chunk counts and SHA-256. Logs have finite server retention; local recovered evidence is not a receiving-PC handoff guarantee.

## BLACK-01 observations

Run `49897345198` records actual fresh startup, first-run guide, Main/Palette rendering, settings pointer interaction/Escape, clean full-quit menu callbacks with process exit code 0, and same-profile restart for both sources. Renderer page errors were empty in that scope. Its final CI failure was a QA error: calling `ElectronApplication.process()` after the Playwright object had been disposed. This does not turn the overall run into PASS and does not invalidate the separately captured process exit observations.

No black screen was observed in these scenarios. The original BLACK-01 triggering conditions are still unavailable, so this is a bounded startup/restart PASS, not proof that every historical black-screen condition is resolved.

## Confirmed GUI issue B25-GUI-QUIT-001

Priority: P1. Classification: BASELINE_EXISTING, newly confirmed by this GUI gate.

Reproduction on both frozen sources:

1. Complete onboarding in a fresh synthetic profile.
2. Open Newsletter from Palette, choose template editing, create a blank issue, edit a topic title.
3. Invoke the actual product `완전 종료` MenuItem callback.
4. The process stays alive and the input is preserved, but no visible unsaved-warning dialog is presented.
5. The tool-local `보건 업무로` action does display its existing dirty guard; `계속 편집` preserves the exact edited title.
6. Apply the text, explicitly save a synthetic JSON work file, verify that the saved file parses and contains the edited title.
7. Full quit with the tool still open remains blocked for the observed 30-second interval.

Sources and matching runtime evidence:

- `desktop-surface-controller.ts:187` sets `settingsActive=true` for a tool handoff; `:193` clears it when the handoff is cleared.
- `PaletteApp.tsx:62` treats `editing || settingsActive || saving` as pending desktop work.
- `WorkExitCoordinator.request()` asks Palette participants before Workspace.
- `RendererExitGuard.ts:18` rejects pending work before module preparation.
- `PaletteApp.tsx:226` hides the quit notice while `settingsActive` is true.
- Main's diagnostic quit subscriber sees release but no request; the draft is still present.
- `WorkExitCoordinator.cancel(blocked)` shows/focuses the blocked Palette. The actual OS capture shows widgets above the document tool after the quit refusal.

The missing warning and failed exit after saving are retained as FAIL, not redefined as successful cancellation. Input preservation and tool-local cancellation are separate PASS observations. Ephemeral runner/harness teardown is not called a normal product exit.

Proposed follow-up: `BETA25-QUIT-HANDOFF-FIX-01`. Separate handoff/visibility suppression from actual dirty work, retain editing/saving barriers and all registered Main/tool exit guards, and return warning/focus to the actual pending work owner. Start with the Palette work-registration and its tests; do not remove the global fail-closed registry or change approval expectations. Validate saved-tool exit, unsaved Newsletter cancel/save/discard, settings, Inventory, widget edit/save, and process cleanup against the frozen baseline. Product repair requires separate approval.

## Existing before-quit technical failure

The original identity remains in the 66 common technical failures:
`electron-p0/tests/newsletter-ai-preload.test.ts :: registers every named channel in Main and disposes candidate bytes with the window`.
The assertion expects `before-quit`; product candidate disposal is registered on `will-quit` at `main.mts:610`. The `before-quit` listener at `main.mts:970` may prevent exit and request work protection. The newly discovered GUI handoff failure is a separate identity and must not be used to explain away or silently resolve that static cleanup assertion. Per-store candidate-byte cleanup was not directly instrumented by this GUI smoke.

## Zoom caution

Application zoom 1/1.5/2 was exercised. Playwright PNG dimensions vary with zoom; a cropped image alone is not proof of a product overflow defect. Physical Windows 150% and 200% DPI and physical dual-monitor behavior are NOT RUN. High-zoom native-layout usability remains NOT VERIFIED.

## Remaining feature execution

Run `49901793370` completed. The five actual R5 GUI identities passed, with zero skips/retries:

| Identity | Current evidence |
|---|---|
| DESK22-C2-I official document | HWP and HWPX read, explicit apply, new HWPX copy, original hashes unchanged, no-clobber, default flag off and isolated unavailable mode |
| DESK22-C3-I structured review/cancel | Actual extracted table, limitations, keyboard apply/focus, copy save, running cancellation, editor and originals preserved |
| DESK22-C4-I general writer | Reviewed Korean/table content saved as HWPX, actual readback, no-clobber, keyboard/focus |
| DESK22-C5-I newsletter | Accepted publication snapshot saved/read back through Main/preload/restricted IPC, no-clobber, save cancellation |
| DESK22-C6-I Sudari | Synthetic reviewed response saved/read back as HWPX, no-clobber, native assistant hide/reopen, settings handoff |

The approved engine staging record is 1,500 files / 83,108,165 bytes; manifest SHA-256 is `db52036a209876bc375fe2b3319f52fcabb9e470f5dbcd933d24c41e03c8f8c5`. The frozen product's Git manifest bytes have the same SHA-256. The ephemeral checkout's manifest status is affected by regeneration/EOL, not a new engine version or source commit.

The initial Inventory harness omitted the approved `개인 물품관리 열기` step. That is a QA navigation assumption, not evidence that Inventory is missing. The initial PNG/PDF launch was correctly rejected because `os.tmpdir()` and `RUNNER_TEMP` referred to different roots. No profile guard was weakened: the next run aligned the harness's TEMP/TMP with RUNNER_TEMP. Run `49904862831` then exposed a missing Palette-readiness wait in the feature harness and a 240-second PNG/PDF timeout without adequate stage diagnostics. These records are preserved as failed QA attempts.

Runs 6–8 retain their original failures and diagnostics. Run 7 records actual Inventory creation/confirmation/listing and native updater available/progress/cancel/failure/Escape PASS. The updater uses QA-only Main IPC mock handlers, with no feed/download/install. Run 8 executes only the remaining dedicated-consent component and A4 output; five R5 and Inventory/updater PASS results are not repeated. See the final matrix and original per-run JSON.

R5 specs retain document/feature/safety assertions; obsolete hidden-Main navigation is replaced with current Palette navigation. This changes navigation assertions and must not be described as a byte-identical rerun. The original R5 `app.exit(0)` cleanup is not normal-quit evidence. OS file-dialog results in those specs are injected, not native Windows dialog interaction.

## Reused technical evidence

The previous final technical comparison remains unchanged: baseline 1896 PASS / 71 FAIL / 5 Pending; candidate 1964 PASS / 66 FAIL / 5 Pending; 66 common failures, 5 resolved, 0 new failures, 63 new passing identities, 0 missing identities. The document supplement records 34 PASS. No full regression, type suite, or root production build was repeated in this task. The internal Electron build is only the executable required for GUI testing.

Neither the 66 failures nor the 5 Pending identities is cleared wholesale by this GUI run. The skipped synthetic NSIS installation remains outside this task's authorization. Native security implementation, engine redistribution, packaging, Release/updater and operational activation retain separate gates.

## Execution history and evidence

See `EXECUTION-HISTORY.json`, per-run decoded log copies, recovered original files, recovery-verification manifests, QA checkpoints, and the final SHA-256 inventory. Log transport copies are UTF-8/LF-normalized from the connector's decoded text; they are not claimed to be byte-identical copies of a server log ZIP. The exported JSON/PNG/binary evidence is reconstructed from base64 and checked against the runner's SHA-256 and chunk count.

R5 synthetic HWP/HWPX fixture files are deleted by its original cleanup: hashes and in-run actual readback assertions are retained, but this package does not claim to contain those original HWPX bytes. Playwright trace ZIPs were not recovered by this log-only harness. No dedicated secret scanner was available locally; new public QA code was inspected and pattern-scanned for credentials/private keys/tokens/private user paths. All generated UI documents and provider responses are synthetic. This best-effort review is not a claim of a comprehensive secret audit.

## Final execution results and limits

| GUI scope | Result | Evidence / limit |
|---|---|---|
| BLACK-01-bounded-start-restart | PASS | Actual baseline/candidate startup, onboarding, Main/Palette render, same-profile restart; no page errors ; Historical exact trigger unavailable; not universal black-screen clearance |
| full-quit-clean-session | PASS | Actual full-quit MenuItem callbacks exit 0 before and after restart  |
| B25-GUI-QUIT-001 | FAIL | Dirty and explicitly saved Newsletter tool open: full quit blocked and warning invisible on both sources ; BASELINE_EXISTING, P1; separate repair approval required |
| tool-local-dirty-cancel | PASS | Existing tool-local guard visible; continue editing keeps exact synthetic title  |
| common-settings-Escape-focus | PASS | Actual settings pointer entry, Escape and Palette restoration; focused R5 keyboard/focus guards  |
| application-zoom-smoke | PASS | Application zoom factors 1/1.5/2 set and captured ; Native high-zoom usability NOT VERIFIED: capture pixel size changes; do not infer a clipping defect |
| physical-DPI-150-200 | NOT RUN | Physical Windows display scale changes ; Single CI display scaleFactor=1 |
| dual-monitor-window-return | NOT RUN | Physical dual-monitor placement and recovery ; Only one 1024x768 virtual display |
| DESK22-C2-I | PASS | Actual HWP/HWPX read, explicit apply, new HWPX copy, originals/no-clobber, default-off/missing engine boundary ; Native OS file-dialog responses injected; R5 app.exit teardown is not normal-quit proof; HWPX bytes cleaned by original harness |
| DESK22-C3-I | PASS | Actual table review, limitations, keyboard/focus, copy save and running cancellation preserve editor/originals ; Native OS file-dialog responses injected; R5 app.exit teardown is not normal-quit proof; HWPX bytes cleaned by original harness |
| DESK22-C4-I | PASS | Actual general writer Korean/table HWPX save and readback, no-clobber ; Native OS file-dialog responses injected; R5 app.exit teardown is not normal-quit proof; HWPX bytes cleaned by original harness |
| DESK22-C5-I | PASS | Actual accepted newsletter publication snapshot HWPX save/readback, no-clobber/save cancel ; Native OS file-dialog responses injected; R5 app.exit teardown is not normal-quit proof; HWPX bytes cleaned by original harness |
| DESK22-C6-I | PASS | Synthetic assistant response HWPX save/readback; character/menu, hide/reopen/settings handoff ; Native OS file-dialog responses injected; R5 app.exit teardown is not normal-quit proof; HWPX bytes cleaned by original harness |
| Inventory-entry-save-handoff | PASS | Actual UI creates synthetic local item after explicit confirmation; tool visible until close and Palette restored ; Exact startup race and item restart persistence not directly exercised |
| Updater-actual-renderer-Main-mock | PASS | Native updater window shows available/progress35/cancel/failure; Escape closes; mock download/cancel once ; QA-only Main IPC handlers; no feed, real download, installation or operational update |
| Sudari-update-notification-link | NOT RUN | Assistant notification linkage to updater ; Updater window tested separately |
| ODT-actual-output | NOT RUN | Actual ODT file generation ; Existing ODT UI enabled assertion only; native helper not staged |
| native-OS-open-save-dialogs | NOT RUN | Actual OS dialog display/keyboard interaction ; Dialog API responses injected; actual file writing/readback separately verified |
| newsletter-cardnews-seven-pages | NOT RUN | Seven-card actual output ; Not exercised by bounded A4 output harness |
| full-registered-newsletter-UI-IPC-AI-chain | NOT RUN | End-to-end registered UI request to dedicated AI consent ; Component native modal integration with mock ports is reported separately |
| candidate-byte-disposal-on-quit | UNRESOLVED | Existing technical before-quit assertion versus actual will-quit listener ; No per-store byte disposal instrumentation; common failure retained |
| newsletter-native-consent-component | PASS | {"calls":1,"review":2,"results":["declined","completed"],"scope":"Frozen AiService + real Main Rose modal, mock dependency ports; no live provider or operational account; not full registered product UI chain"} ; Frozen AiService and actual Main Rose modal with injected mock ports; not full registered UI chain |
| newsletter-A4-actual-files | PASS | Actual PNG 2480x3508 and PDF one page created, parsed in runner and recovered with matching SHA256 ; Separate composite save/restart scenario timed out; not an overall test PASS |
| newsletter-composite-save-restart | BLOCKED | Composite scenario timed out at 240 seconds and worker teardown at 60 seconds after actual outputs and synthetic work JSON existed ; UNRESOLVED: exact stop point not captured; trace ZIP unavailable. Do not assign to product or harness without further evidence |

Native Newsletter consent integration uses the frozen compiled AiService, actual Main Rose confirmation, and injected mock dependency ports. It is not represented as the full registered product UI-to-IPC chain. Cancel/default focus and explicit approval are observed separately from the previously preserved strict security tests. Actual provider network calls remain zero.

### Latest recovered features.json

```text
{
  "source": "0e71b176f59f31851f813c8ce1b29eef5ce4071f",
  "steps": [
    {
      "name": "Newsletter dedicated consent actual native UI with frozen AiService and mock fetch",
      "status": "PASS",
      "detail": {
        "calls": 1,
        "review": 2,
        "results": [
          "declined",
          "completed"
        ],
        "scope": "Frozen AiService + real Main Rose modal, mock dependency ports; no live provider or operational account; not full registered product UI chain"
      }
    }
  ],
  "errors": [],
  "syntheticOnly": true,
  "cleanup": {
    "exitCode": 0,
    "method": "close tool via product window close then full-quit menu"
  }
}
```

### Latest recovered broad-commands.json

```text
[
  {
    "file": "final-newsletter-output",
    "status": 1,
    "signal": null
  }
]
```

### Latest recovered output-progress.log

```text
launched
template-open
synthetic-json-loaded
synthetic-image-linked
export-requested

```

### Latest recovered a4-png-sha256.txt

```text
a4-png 488129 9dbf0abf06ba2caf6d877d9009754b7c3161c95cdcb6e93f0ab24efe92efe939

```

### Latest recovered a4-pdf-sha256.txt

```text
a4-pdf 243208 cfbea8f79621e5b0f953800bbba72fa3a360ccfc3f487487f460aeef013bb69c

```

### Latest recovered final-newsletter-output.log

```text

Running 1 test using 1 worker
T
Worker teardown timeout of 60000ms exceeded.

Failed worker ran 1 test:
electron-p0\e2e\final-newsletter-output.e2e.ts:12:1 › synthetic newsletter creates actual A4 PNG and PDF


  1) electron-p0\e2e\final-newsletter-output.e2e.ts:12:1 › synthetic newsletter creates actual A4 PNG and PDF

    Test timeout of 240000ms exceeded.

    Error Context: artifacts\electron-p0-e2e\final-newsletter-output.e2-6793d-eates-actual-A4-PNG-and-PDF\error-context.md

    attachment #2: trace (application/zip) ─────────────────────────────────────────────────────────
    artifacts\electron-p0-e2e\final-newsletter-output.e2-6793d-eates-actual-A4-PNG-and-PDF\trace.zip
    Usage:

        npx playwright show-trace artifacts\electron-p0-e2e\final-newsletter-output.e2-6793d-eates-actual-A4-PNG-and-PDF\trace.zip

    ────────────────────────────────────────────────────────────────────────────────────────────────

  1 failed
    electron-p0\e2e\final-newsletter-output.e2e.ts:12:1 › synthetic newsletter creates actual A4 PNG and PDF
  1 error was not a part of any test, see above for details


```

### Latest recovered processes-after.json

```text
{
  "processes": [],
  "count": 0
}

```

The old C5 metadata literal `pngPdfActual: BLOCKED_RUNNER_RENDER_TIMEOUT` is inherited from its approved harness and is not the current A4 outcome. Only the actual output scenario, recovered output files/hashes, and original failure records determine that result. Card-news seven-page output is NOT RUN.

## Preservation, cleanup and security

Product paths (src, Main, Preload, Renderer, package and lockfile) are byte-identical to the frozen product Source. The execution branch only adds QA workflow/harness/report material. Original integration HEAD `672946f32afbf285177b21c1a1ce81e7f86544a9`, old final-regression QA HEAD `0f7e93c8201be2d0d73f544af305c36bb70420ff`, and main `9b557fb10bef32ff986dddcba3abf8fad01d2d06` remain unchanged. The integration worktree's pre-existing modified engine manifest and untracked reports, and the legacy worktree's attachments/local Store report, are preserved. These worktrees are not claimed clean.

No existing local app was closed, replaced or installed; no user profile, private records, OAuth state, Windows policy or credentials were modified. No real AI/auth/DB/synchronization call, operational update/feed change, packaging or Release was performed. Per-run process inventories record post-harness cleanup, which is distinct from the failed normal product quit. Native security and engine redistribution remain separate approval gates.

All recovered original file bytes were verified by SHA-256 and chunk count. The evidence inventory excludes alternate Git index scratch files; no source/evidence cleanup was performed. No Artifacts or cache were uploaded; the public standard runner workflow has no deployment trigger chain. Logs have finite retention and the complete raw evidence is on the approved E: QA path; this is not a remote-only PC handoff or permanent evidence-repository claim. Sanitized report/metadata can be preserved on the independent QA branch without uploading profiles or raw private data.

See `PRODUCT-AND-REMOTE-PROTECTION.json`, `SECURITY-REVIEW.json`, `R5-HARNESS-ADAPTATION.json`, `EXECUTION-HISTORY.json`, `BETA25-GUI-DEFECTS.json`, `BETA25-GUI-QA-MATRIX.json`, and `BETA25-GUI-EVIDENCE-SHA256.json`.

## Follow-up gate

Recommend a separately approved `BETA25-QUIT-HANDOFF-FIX-01` to repair the confirmed P1 only, then focused dirty/saved-tool quit, owner/focus, widget pending, Inventory/settings and updater exit-guard checks. Preserve the frozen candidate and baseline evidence. Resolve remaining NOT RUN/BLOCKED GUI scopes in a policy-permitted environment. Do not start packaging, RC, main merge, actual update, Release, native security activation or engine redistribution from this result.

Execution runs: [baseline/candidate quit evidence](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49900456743), [five document GUI identities](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49901793370), [Inventory and updater mock](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49907991384), [remaining consent/output](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49909681570). Execution QA Source: `9715876b9c4a1b67c1ef47a9ba1d824d80d545b6`; input QA Source remains distinct.

## Unresolved output/restart diagnostics

`B25-GUI-OUTPUT-RESTART-002` remains UNRESOLVED/BLOCKED. Actual A4 PNG/PDF files and a synthetic work JSON exist, but the composite test timed out after 240 seconds and its worker teardown after 60 seconds. No trace or exact stopped operation was recovered. This is not proof that PNG/PDF generation failed, that restart itself failed, or that the problem is only in the harness. Do not equate it with the separately confirmed full-quit defect. A minimal separately approved `BETA25-GUI-OUTPUT-RESTART-DIAG-01` should instrument only the remaining leave/quit/restart boundary and recover its trace, comparing baseline if needed; do not repeat the successful output or complete regression.

Main stderr also contains `MaxListenersExceededWarning` for repeated confirmation-window lifecycle listeners (`closed`, `will-navigate`, `render-process-gone`, `will-quit`). Record `B25-GUI-LISTENER-003` as UNRESOLVED. A warning alone is not proof of a leak, root cause, or new integration regression. No listener limit or security setting was changed to suppress it.

Final GUI gate: **FAIL with additional BLOCKED/NOT RUN scopes. Packaging entry is not recommended.** Repair approval is needed for the confirmed P1; diagnostic approval is needed for the bounded unresolved restart/lifecycle scope. The 66 common technical failures and five Pending remain separately preserved. No additional source or QA execution is performed after this gate.
