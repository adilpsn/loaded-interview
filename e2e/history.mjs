import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const out = "e2e/screenshots/history";
mkdirSync(out, { recursive: true });
const errors = [];
const report = {};
const fail = (message) => {
  throw new Error(message);
};

const b = await chromium.launch();
const context = await b.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
const p = await context.newPage();
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
p.on("pageerror", (e) => errors.push(String(e)));

async function shots(name, full = false) {
  for (const scheme of ["light", "dark"]) {
    await p.evaluate((dark) => {
      if (dark) document.documentElement.dataset.theme = "dark";
      else delete document.documentElement.dataset.theme;
    }, scheme === "dark");
    await p.waitForTimeout(150);
    await p.screenshot({ path: `${out}/${name}-${scheme}.png`, fullPage: full });
  }
  await p.evaluate(() => delete document.documentElement.dataset.theme);
}

await p.goto(base);
await p.waitForTimeout(1200);
report.icons = await p.evaluate(() => [...document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]')].map((l) => l.getAttribute("href")));
await shots("01-setup");

await p.getByRole("button", { name: "Just the role" }).click();
await p.getByLabel("Job title").fill("AI Engineer");
await p.getByRole("button", { name: /More options/ }).click();
await p.getByRole("button", { name: "3", exact: true }).click();
await p.getByRole("button", { name: "Build my prep brief" }).click();
await p.getByRole("heading", { name: "Practise these first" }).waitFor({ timeout: 60000 });
await shots("02-brief", true);

const [download] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: "Export this brief" }).click()]);
const exported = `${out}/exported-brief.json`;
await download.saveAs(exported);
report.exportName = download.suggestedFilename();
if (!/^loaded-brief-[a-z0-9-]+-\d{4}-\d{2}-\d{2}\.json$/.test(report.exportName)) fail("unexpected export name " + report.exportName);
if (JSON.parse(readFileSync(exported, "utf8")).kind !== "loaded.prep-brief") fail("export is not a brief file");

await p.getByRole("button", { name: "Start the interview" }).click();
await p.getByLabel(/Your answer:/).waitFor({ timeout: 60000 });
await shots("03-interview");
const sessionId = await p.evaluate(() => sessionStorage.getItem("loaded.session"));

await p.getByRole("button", { name: "History" }).click();
await p.getByRole("heading", { name: "Your history." }).waitFor();
report.rows = await p.locator(".history-row .history-title").allInnerTexts();
if (report.rows.length !== 2) fail("expected one brief and one interview, got " + report.rows.join(" | "));
if ((await p.locator(".history-now").count()) !== 2) fail("both items should be marked open");
await shots("04-history");
await p.setViewportSize({ width: 390, height: 844 });
await shots("05-history-mobile", true);
await p.setViewportSize({ width: 1440, height: 1000 });

const stepButton = (name) => p.getByRole("navigation", { name: "Steps" }).getByRole("button", { name });
const deleteInterview = () => p.getByRole("button", { name: /^Delete .*, technical/ }).click();
await deleteInterview();
await p.locator(".toast").waitFor();
await shots("06-toast");
await p.getByRole("button", { name: "Undo" }).click();
await p.getByRole("button", { name: /^Delete .*, technical/ }).waitFor();
if (await stepButton(/Interview/).isDisabled()) fail("undo did not restore the interview");

await deleteInterview();
if (!(await stepButton(/Interview/).isDisabled())) fail("deleted interview is still reachable");
await p.locator(".toast").waitFor({ state: "detached", timeout: 10000 });
await p.waitForTimeout(500);
report.serverAfterDelete = (await p.request.get(`${base}/api/sessions/${sessionId}`)).status();
if (report.serverAfterDelete !== 404) fail("server still has the deleted interview");

await p.getByRole("button", { name: "Clear all history" }).click();
await shots("07-confirm");
await p.getByRole("button", { name: "Delete all" }).click();
await p.getByText("No briefs yet.").waitFor();
await p.getByRole("button", { name: "Undo" }).click();
await p.locator(".history-row").first().waitFor();
await p.getByRole("button", { name: "Clear all history" }).click();
await p.getByRole("button", { name: "Delete all" }).click();
await p.getByText("No briefs yet.").waitFor();
await shots("08-empty");
if (!(await stepButton(/brief/i).isDisabled())) fail("brief step still enabled after clear");

const bad = `${out}/not-a-brief.json`;
writeFileSync(bad, JSON.stringify({ hello: "world" }));
await p.locator('input[type="file"]').setInputFiles(bad);
await p.getByText("That file isn't a loaded prep brief.").waitFor();
await p.locator('input[type="file"]').setInputFiles(exported);
await p.getByRole("heading", { name: "Practise these first" }).waitFor();
await p.getByRole("button", { name: "History" }).click();
report.afterImport = await p.locator(".history-row .history-title").allInnerTexts();

await p.goto(base + "/about");
await p.waitForTimeout(800);
await shots("09-about");

await b.close();
report.errors = errors;
console.log(JSON.stringify(report, null, 2));
if (errors.length) process.exit(1);
