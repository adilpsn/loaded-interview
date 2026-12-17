import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const jobUrl = process.env.JOB_URL ?? "https://job-boards.greenhouse.io/anthropic/jobs/4985877008";
const out = "e2e/screenshots/features";
mkdirSync(out, { recursive: true });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
const report = {};
p.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
p.on("pageerror", (e) => errors.push(String(e)));
p.on("response", (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`); });
await p.goto(base);

await p.getByRole("button", { name: "Read the ad from it" }).click();
await p.getByLabel("Or read it from a link").fill("http://169.254.169.254/latest/meta-data/");
await p.getByRole("button", { name: "Read the ad" }).click();
await p.getByText("That address isn't a public website.").waitFor({ timeout: 20000 });
errors.length = 0;
await p.getByLabel("Or read it from a link").fill(jobUrl);
await p.getByRole("button", { name: "Read the ad" }).click();
await p.waitForFunction(() => (document.querySelector("#jd")?.value ?? "").length > 200, null, { timeout: 30000 });
report.jobTextChars = (await p.locator("#jd").inputValue()).length;

await p.getByRole("button", { name: "Paste text instead" }).click();
await p.getByLabel("Your CV text").fill("Data Engineer, 2021 to now: built Airflow pipelines moving 2 TB a day into Snowflake and cut the nightly batch from 5 hours to 50 minutes. Before that, analyst: SQL, dbt, Looker. Skills: Python, SQL, Airflow, Docker, AWS basics.");
await p.getByRole("button", { name: /More options/ }).click();
await p.getByRole("button", { name: "3", exact: true }).click();
await p.screenshot({ path: out + "/01-setup-url-cv.png", fullPage: true });
await p.getByRole("button", { name: "Skip to the interview" }).click();
await p.getByLabel(/Your answer:/).waitFor({ timeout: 60000 });
report.questions = await p.locator(".question-title").first().innerText();

const weak = "I would look at the logs and fix whatever was wrong. We usually sort things out as a team.";
await p.getByLabel(/Your answer:/).fill(weak);
await p.getByRole("button", { name: "Send answer" }).click();
await p.getByRole("heading", { name: "Feedback on your answer" }).waitFor({ timeout: 60000 });
report.firstScore = await p.locator(".feedback-score").innerText();
report.followUp = await p.locator(".followup-q").innerText().catch(() => null);
await p.screenshot({ path: out + "/02-feedback-followup.png", fullPage: true });

if (report.followUp) {
  await p.getByRole("button", { name: "Answer the follow-up" }).click();
  await p.getByLabel(/Your reply/).fill("Concretely, I added alerting on error rate, traced the failures to a bad config push, rolled it back, and errors dropped from about 300 an hour to zero.");
  await p.getByRole("button", { name: "Send reply" }).click();
  await p.getByText(/With your reply, the score for this question/).waitFor({ timeout: 60000 });
  report.afterFollowUp = await p.getByText(/With your reply/).innerText();
}

await p.getByRole("button", { name: "Show a stronger answer" }).click();
await p.locator(".stronger-text").waitFor({ timeout: 60000 });
report.placeholders = await p.locator(".stronger-text .placeholder").count();
await p.screenshot({ path: out + "/03-stronger.png", fullPage: true });

await p.getByRole("button", { name: "Try this question again" }).click();
report.retryPrefilled = (await p.getByLabel(/Your answer:/).inputValue()) === weak;
await p.getByLabel(/Your answer:/).fill("At my last job our checkout API started returning errors after a deploy. I owned the on-call that week, so I checked the error-rate dashboard, saw failures began with a config change, rolled it back within ten minutes, and added a pre-deploy config validation step. Errors went from about 300 an hour to zero and the check has blocked two bad configs since.");
await p.getByRole("button", { name: "Send answer" }).click();
await p.getByText(/Your scores:/).waitFor({ timeout: 60000 });
report.scoreHistory = await p.getByText(/Your scores:/).innerText();
await p.screenshot({ path: out + "/04-retry.png", fullPage: true });

await p.setViewportSize({ width: 390, height: 844 });
await p.waitForTimeout(400);
await p.screenshot({ path: out + "/05-mobile.png", fullPage: true });
report.overflow = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
report.errors = errors;
console.log(JSON.stringify(report, null, 2));
await b.close();
