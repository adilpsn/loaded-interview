import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const out = "e2e/screenshots/gap-lab";
mkdirSync(out, { recursive: true });
const CV = `Priya Raman, Backend Engineer
Lumen Health (2021-present)
- Built a semantic search service over 200k clinical notes using Elasticsearch and sentence embeddings
- Wrote and iterated on the prompts for our internal Slack Q&A bot used by 300 staff
- Python (FastAPI, pandas), PostgreSQL, Docker
- Led the cross-team rollout of the search service, presenting progress to clinical and product leads every fortnight`;
const CV_VERDICTS = /In your CV|Partly in your CV|Not in your CV yet/;
const report = {};
const errors = [];
const fail = (message) => {
  throw new Error(message);
};

const b = await chromium.launch();

async function page(viewport = { width: 1440, height: 1000 }) {
  const context = await b.newContext({ viewport });
  const p = await context.newPage();
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("pageerror", (e) => errors.push(String(e)));
  return p;
}

{
  const p = await page();
  await p.goto(base);
  await p.getByRole("button", { name: "Try an example" }).click();
  await p.getByRole("button", { name: "Paste text instead" }).click();
  await p.getByLabel("Your CV text").fill(CV);
  await p.getByRole("button", { name: "Build my prep brief" }).click();
  await p.getByRole("heading", { name: "Practise these first" }).waitFor({ timeout: 60000 });
  report.cvUrl = new URL(p.url()).search;
  await p.screenshot({ path: out + "/01-brief-cv.png", fullPage: true, animations: "disabled" });

  const toggles = p.locator(".skill-toggle");
  report.skills = await toggles.count();
  for (let i = 0; i < report.skills; i++) await toggles.nth(i).click();
  const quotes = await p.locator(".quote").allTextContents();
  report.quotes = quotes.length;
  const flat = CV.toLowerCase().replace(/\s+/g, " ");
  const missing = quotes.filter((q) => !flat.includes(q.toLowerCase().replace(/\s+/g, " ").replace(/[."]+$/, "")));
  if (missing.length) fail("Quotes not in the CV: " + missing.join(" | "));
  if (await p.getByRole("group", { name: /Your rating/ }).count()) fail("Self-rating shown although a CV was given");
  await p.locator("details.brief-more summary").first().click();
  await p.locator("details.brief-more summary").nth(1).click();
  await p.screenshot({ path: out + "/02-brief-cv-open.png", fullPage: true, animations: "disabled" });

  await p.reload();
  await p.getByRole("heading", { name: "Practise these first" }).waitFor();
  report.briefSurvivesReload = true;

  const first = p.locator(".first-item").first();
  report.firstSkill = await first.locator(".first-name").textContent();
  await first.getByRole("button", { name: /Practise/ }).click();
  await p.getByText("Practice set:").waitFor({ timeout: 60000 });
  report.practiceLabel = await p.locator(".interview-grid .label").first().textContent();
  await p.screenshot({ path: out + "/03-practice.png", fullPage: true, animations: "disabled" });
  await p.locator('form[aria-label^="Your answer"] textarea').first().fill(
    "I haven't owned this end to end yet. Closest is the semantic search over clinical notes: I chose chunk sizes, compared two embedding models on 50 hand-labelled queries and tracked recall at 10. I'd bring the same habit here: a small golden set before any change ships.",
  );
  await p.getByRole("button", { name: "Send answer" }).click();
  await p.locator("[id^=fb-]").first().waitFor({ timeout: 60000 });
  await p.getByRole("button", { name: /Prep brief/ }).click();
  await p.getByRole("heading", { name: "Practise these first" }).waitFor();
  report.trend = await p.locator(".trend").first().textContent();
  await p.screenshot({ path: out + "/04-brief-after-practice.png", fullPage: true, animations: "disabled" });
  await p.context().close();
}

{
  const p = await page({ width: 390, height: 844 });
  await p.goto(base);
  await p.getByRole("button", { name: "Just the role" }).click();
  await p.getByLabel("Job title").fill("Product Manager");
  await p.getByRole("button", { name: "Build my prep brief" }).click();
  await p.getByRole("heading", { name: "Practise these first" }).waitFor({ timeout: 60000 });
  const text = await p.locator("main.brief").innerText();
  if (CV_VERDICTS.test(text)) fail("A CV verdict appeared without a CV");
  report.noCvUnrated = await p.locator(".level-unrated").count();
  await p.screenshot({ path: out + "/05-brief-nocv-mobile.png", fullPage: true, animations: "disabled" });
  await p.locator(".skill-toggle").first().click();
  await p.getByRole("button", { name: "Not yet" }).click();
  await p.locator(".first-item").first().waitFor();
  report.noCvFirst = await p.locator(".first-item .level").first().textContent();
  if (CV_VERDICTS.test(await p.locator("main.brief").innerText())) fail("A CV verdict appeared after self-rating");
  await p.screenshot({ path: out + "/06-brief-nocv-rated-mobile.png", fullPage: true, animations: "disabled" });
  await p.context().close();
}

await b.close();
report.consoleErrors = errors;
console.log(JSON.stringify(report, null, 2));
if (errors.length) process.exit(1);
