# Desktop widget proposals — approval pending

Base product: 479f086ee08df64c43bc7d116e8c577bff214a61. This standalone HTML is **not imported by the product**. A: Compact Rose; B: Modern Rose Bento. Product implementation, Windows packaging and release are not authorized in this phase.

Both designs use the existing Pretendard font, existing Soft Rose token palette, an original neutral synthetic wallpaper, and identical synthetic data fixed at 2026-12-14 09:41:26. Populated state: 3 events today, 6 tasks/2 completed/4 remaining, report due D-4. Local/BOGUNON/Google connection shown is synthetic, not an OAuth result. Short calendar titles disclose full text via title, overflow is +2; no essential event is removed from the existing product.

Full comparison: same 1440×900 CSS viewport, DPR 1, 100% browser scale. Compact design study: same 1024×720 CSS viewport. Actual Windows workArea, OS DPI, transparent Electron compositing, dragging, persistence and Google APIs are NOT RUN. Mobile detail sheet is enlarged to fit columns, not a physical-size comparison.

Four independent widget surfaces only; there is no enclosing dashboard. Clock time dominates; summary separates counts/D-Day; calendar retains category labels and current date; tasks retain completed entries and add affordance. Empty task samples demonstrate a manually compact size, **not** automatic resizing or permission to overwrite user geometry.

A uses 18px frames, 54px clock, low 142px summary/clock, 442px calendar and dense 280px task list. B uses role-based 22–26px frames, 60px clock, a 152px split summary with D-Day band, right-side 474px calendar and left-side 248px list. This is an aspect-ratio/type/layout choice, not just a tint change. Large clock text is the sole deliberate exception to the older DESIGN.md focal-size range; the new user request authorizes proposal exploration, not product integration.

Dock and 196×40 Compact Launcher are common static references: same default order/action names and unchanged on both images. They are simplified HTML presentation references, not a newly approved Dock or launcher implementation; the real components remain untouched. No sign-in, school API or user store is invoked.

Retain existing WidgetFrame/geometry/ownership and resize contracts after selection. Do not move existing users to these proposed arrangements automatically. Any proposed default arrangement is for new profiles or an explicit user-selected default/reset action with cancel support.

Rendering uses a temporary Playwright tool on an Ubuntu GitHub runner, existing repository font and installed Chrome. It does not install product dependencies, compile the product or package executables. The guard proves src/, electron-p0/, DESIGN.md and package manifests match the base.

Generated PNGs, comparison sheets, mobile details and hashes will be linked here after browser review. Windows/Electron validation remains separate after user design selection.
