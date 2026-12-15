import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";

const output = new URL("../../artifacts/beta25-dialog-qa/", import.meta.url);
await mkdir(output, { recursive: true });
const server = await createServer({ server: { host: "127.0.0.1", port: 4178 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch();
const checks = [];
try {
  for (const fixture of [{ name: "desktop-100", width: 1440, height: 900, deviceScaleFactor: 1 }, { name: "compact-150", width: 820, height: 620, deviceScaleFactor: 1.5 }]) {
    const context = await browser.newContext({ viewport: { width: fixture.width, height: fixture.height }, deviceScaleFactor: fixture.deviceScaleFactor });
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:4178/qa/dialog.html");
    const dialog = page.getByRole("dialog", { name: "학교 업무 시스템 열기" });
    await dialog.waitFor();
    const box = await dialog.boundingBox();
    const inBounds = box !== null && box.x >= 0 && box.y >= 0 && box.x + box.width <= fixture.width && box.y + box.height <= fixture.height;
    await page.screenshot({ path: fileURLToPath(new URL(`${fixture.name}.png`, output)), fullPage: true });
    await page.keyboard.press("Escape");
    const closed = await dialog.count() === 0;
    const widgetUsable = await page.getByRole("button", { name: "기존 위젯" }).isEnabled();
    checks.push({ ...fixture, inBounds, escapeClosed: closed, widgetUsable });
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}
await writeFile(new URL("report.json", output), JSON.stringify({ syntheticOnly: true, noRealLogin: true, checks }, null, 2));
if (checks.some((check) => !check.inBounds || !check.escapeClosed || !check.widgetUsable)) process.exitCode = 1;
