import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Page } from "@playwright/test";
import type { Sample } from "../../src/lib/a2ui/sample";

const BASE = process.env.SPIKE_BASE_URL ?? "http://localhost:3417";
const HERE = import.meta.dirname;
const ASSETS = join(HERE, "..", "..", "docs", "decisions", "assets");
const only = process.argv.slice(2);

const samples: Sample[] = readdirSync(join(HERE, "samples"))
  .filter((name) => name.endsWith(".jsonl"))
  .sort()
  .flatMap((name) =>
    readFileSync(join(HERE, "samples", name), "utf8")
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line) as Sample),
  )
  .filter((sample) => only.length === 0 || only.includes(sample.id));

interface DomStats {
  text: string;
  height: number;
  elements: number;
  inputs: number;
  textareas: number;
  buttons: number;
  checkboxes: number;
  customTags: string[];
}

const SURFACE_STATS_SCRIPT = `(() => {
  const root = document.querySelector('[data-testid="surface"]');
  const stats = { text: "", height: 0, elements: 0, inputs: 0, textareas: 0, buttons: 0, checkboxes: 0, customTags: [] };
  const tags = new Set();
  const walk = (node) => {
    for (const child of Array.from(node.children)) {
      stats.elements++;
      const tag = child.tagName.toLowerCase();
      if (tag.includes("-")) tags.add(tag);
      if (tag === "input") {
        if (child.type === "checkbox" || child.type === "radio") stats.checkboxes++;
        else stats.inputs++;
      }
      if (tag === "textarea") stats.textareas++;
      if (tag === "button") stats.buttons++;
      if (child.shadowRoot) walk(child.shadowRoot);
      walk(child);
    }
  };
  walk(root);
  stats.text = root.innerText.trim();
  stats.height = root.getBoundingClientRect().height;
  stats.customTags = Array.from(tags).sort();
  return stats;
})()`;

function surfaceStats(page: Page): Promise<DomStats> {
  return page.evaluate(SURFACE_STATS_SCRIPT);
}

async function roundTrip(page: Page, pickChoice: boolean) {
  const filled: string[] = [];
  const fields = page.locator('[data-testid="surface"] textarea, [data-testid="surface"] input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=hidden])');
  const count = await fields.count();
  for (let index = 0; index < count; index++) {
    const field = fields.nth(index);
    if (!(await field.isEditable())) continue;
    const value = `fill-${index}-zq`;
    await field.fill(value);
    filled.push(value);
  }
  const choices = page.locator(
    '[data-testid="surface"] .a2ui-chip[aria-pressed="false"], [data-testid="surface"] input[type=checkbox]:not(:checked), [data-testid="surface"] input[type=radio]',
  );
  let choicePicked = false;
  if (pickChoice && (await choices.count()) > 0) {
    await choices.first().click();
    choicePicked = true;
  }
  const buttons = page.locator('[data-testid="surface"] button:not(.a2ui-chip)');
  const buttonCount = await buttons.count();
  if (buttonCount === 0) return { filled, choicePicked, choiceCarried: undefined, clicked: false, actions: [] as unknown[], carried: 0 };
  await buttons.nth(buttonCount - 1).click();
  await page.waitForTimeout(300);
  const outbound = JSON.parse((await page.locator('[data-testid="outbound"]').innerText()) || "[]") as Record<string, unknown>[];
  const actions = outbound.filter((message) => "action" in message);
  const serialized = JSON.stringify(actions);
  const carried = filled.filter((value) => serialized.includes(value)).length;
  const choiceCarried = choicePicked ? /\[\s*"[^"]+/.test(serialized) : undefined;
  return { filled, choicePicked, choiceCarried, clicked: true, actions, carried };
}

async function main() {
  mkdirSync(join(HERE, "results"), { recursive: true });
  mkdirSync(ASSETS, { recursive: true });
  const browser = await chromium.launch();
  const results = [];
  for (const sample of samples) {
    const page = await browser.newPage({ viewport: { width: 900, height: 900 } });
    const consoleErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });
    page.on("pageerror", (error) => consoleErrors.push(`pageerror: ${error.message}`));
    await page.goto(`${BASE}/spike/a2ui?id=${encodeURIComponent(sample.id)}`);
    await page.locator('[data-testid="render-state"]').waitFor({ timeout: 30000 });
    await page.waitForTimeout(500);
    const state = await page.locator('[data-testid="render-state"]').getAttribute("data-state");
    const stateText = await page.locator('[data-testid="render-state"]').innerText();
    const dom = await surfaceStats(page);
    const empty = dom.text.length === 0 || dom.height < 24;
    const startupOutbound = JSON.parse((await page.locator('[data-testid="outbound"]').innerText()) || "[]") as Record<string, unknown>[];
    const outboundErrors = startupOutbound.filter((message) => "error" in message);
    await page.screenshot({ path: join(HERE, "results", "shots", `${sample.id}.png`), fullPage: true });
    const trip =
      sample.surface !== "prep-brief" && state === "rendered" ? await roundTrip(page, sample.surface === "answer-input") : undefined;
    const renders = state === "rendered" && !empty && consoleErrors.length === 0 && outboundErrors.length === 0;
    results.push({
      id: sample.id,
      surface: sample.surface,
      format: sample.format,
      catalog: sample.catalog,
      model: sample.model,
      valid: sample.valid,
      state,
      stateText,
      empty,
      consoleErrors,
      outboundErrors,
      renders,
      dom: { ...dom, text: dom.text.slice(0, 300) },
      roundTrip: trip,
    });
    console.log(sample.id, state, renders ? "RENDERS" : "FAILS", consoleErrors.length, trip ? `trip ${trip.carried}/${trip.filled.length} choice=${trip.choiceCarried} actions=${trip.actions.length}` : "");
    await page.close();
  }
  await browser.close();
  const out = join(HERE, "results", only.length ? "verify-partial.json" : "verify.json");
  writeFileSync(out, JSON.stringify(results, null, 2));
}

await main();
