# Modern Rose C — school launcher alignment correction

Base: `dc296b4166a5a3c45cdcc3a0f766761e0d4ab3de` (product `72c000fdabdf5ef6d243247a041d3b6b78413bdb`).
Branch: `codex/modern-rose-launcher-alignment-20261212`.

The user confirmed that the compact school launcher belongs directly above the left edge of the independent widget group. The released review candidate renders the C grid aligned to the right, but an unset launcher position falls back to the desktop's top-left. The explicit starter action recreates the school widget without its old position; it therefore also used that wrong desktop-origin fallback.

## Correction

`modernRoseLauncherPosition` computes the unset C launcher position from the actual rendered widget group, using the same grid width, margin and row metrics as the Palette. The launcher sits 12 logical pixels above the group's top edge and aligns with its left edge. Existing boundary normalization and popup direction adjustment remain authoritative.

- No appearance, widget geometry, Launcher size (196×40), Dock or action changes.
- Saved launcher positions, including `{x:0,y:0}`, always take precedence. Legacy/custom profiles are not silently rewritten.
- New C profiles and an explicitly selected default layout receive the group-aligned fallback. The existing explicit reset/undo transaction remains unchanged.
- Moving/resizing a widget does not overwrite a saved independent launcher position.
- Startup, viewport changes and rendering do not write layout settings. No schema migration, native behavior, OAuth, school address, authentication or user-file edit is involved.

## Validation

- RED: seven added cases failed before the resolver existed; the original eight layout cases passed.
- GREEN: 15 layout cases passed, including six logical work-area sizes (1920×1080 through 900×680), existing positions, explicit reset and original-document preservation.
- Related suite: **34 PASS / 0 FAIL**, four files: modern-rose-layout, palette-launcher-integration, compact-school-launcher and palette-ux-layout. The actual Palette integration checks group-aligned DOM position and zero persistence calls; existing resize integration preserves independent launcher settings.
- Renderer TypeScript: PASS. `git diff --check`: PASS.
- No local product build or packaging. No running EXE/ASAR patching, update-feed change, operating-system policy change or real user profile mutation.

The current local Portable has not received this fix. Windows GUI correction and user visual approval remain **NOT RUN / PENDING** because computer-use policy blocks the app. Synthetic jsdom/layout tests are not Windows GUI evidence. A future approved candidate/update must include the fix; inspect existing layout first, then explicitly apply the default layout in its isolated profile, verify the launcher/group relationship, save/restart, verify cancellation and preserve custom positions. Do not use another side-by-side installation as a substitute for the eventual installed update-path check.

Raw local evidence remains outside Git; no user screenshots, identifiers, account state, tokens or profile data are uploaded. This report and the synthetic tests describe the source correction without claiming packaged execution success.
