import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const [endpoint = "http://127.0.0.1:9223", outputDirectory = "artifacts/beta25-dialog-native"] = process.argv.slice(2);
await mkdir(outputDirectory, { recursive: true });
const browser = await chromium.connectOverCDP(endpoint);
const deadline = Date.now() + 30_000;
let page;
while (Date.now() < deadline && page === undefined) {
  page = browser.contexts().flatMap((context) => context.pages()).find((candidate) => candidate.url().startsWith("http"));
  if (page === undefined) await new Promise((resolve) => setTimeout(resolve, 250));
}
if (page === undefined) throw new Error("Windows product WebView page was not exposed through the owned CDP endpoint.");

const syntheticUrl = "https://portal.example.invalid/qa-dialog";
await page.evaluate(() => localStorage.setItem("school-health-desk.desktop-settings.v1", JSON.stringify({ closeToTray: false, onboardingVersion: 1 })));
await page.reload();
await page.waitForLoadState("domcontentloaded");
await page.evaluate(async (url) => {
  const internals = globalThis.__TAURI_INTERNALS__;
  if (internals === undefined) throw new Error("Tauri invoke bridge is unavailable.");
  await internals.invoke("save_work_portal_url", { url });
}, syntheticUrl);

const openDialog = async () => {
  await page.keyboard.press("Control+K");
  const search = page.getByRole("textbox", { name: "명령 검색" });
  await search.fill("업무포털");
  await search.press("Enter");
  const dialog = page.getByRole("dialog", { name: "학교 업무 시스템 열기" });
  await dialog.waitFor();
  return dialog;
};

const checks = { source: process.env.GITHUB_SHA ?? "unknown", executable: process.env.QA_EXECUTABLE ?? "unknown", syntheticUrl, installed: false };
let dialog = await openDialog();
const copy = await dialog.innerText();
checks.urlShown = copy.includes(syntheticUrl);
checks.systemShown = copy.includes("업무포털");
checks.schoolFallbackShown = copy.includes("연결된 학교 정보 없음");
checks.securityGuidanceShown = copy.includes("자동 로그인·업무 처리") && copy.includes("공식 출처를 검증하지 않았습니다");
const bounds = await dialog.boundingBox();
const viewport = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
checks.inBounds = bounds !== null && bounds.x >= 0 && bounds.y >= 0 && bounds.x + bounds.width <= viewport.width && bounds.y + bounds.height <= viewport.height;
await page.screenshot({ path: `${outputDirectory}/windows-product-dialog-light.png` });
await page.keyboard.press("Escape");
checks.escapeClosed = await dialog.count() === 0;

dialog = await openDialog();
await dialog.getByRole("button", { name: "취소" }).click();
checks.cancelClosed = await dialog.count() === 0;

dialog = await openDialog();
await dialog.getByRole("button", { name: "브라우저에서 열기" }).click();
await dialog.waitFor({ state: "detached" });
checks.confirmClosed = true;
checks.widgetUsable = await page.getByRole("button", { name: /MY FINANCE 개인 수입 관리/ }).isEnabled();

await writeFile(`${outputDirectory}/windows-product-report.json`, JSON.stringify(checks, null, 2));
console.log(JSON.stringify(checks));
await browser.close();
if (Object.entries(checks).some(([key, value]) => typeof value === "boolean" && key !== "installed" && !value)) process.exitCode = 1;
