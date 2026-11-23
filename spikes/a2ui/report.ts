import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Sample } from "../../src/lib/a2ui/sample";
import { analyse, extract } from "./structure";

interface Verified {
  id: string;
  renders: boolean;
  roundTrip?: { filled: string[]; carried: number; choicePicked: boolean; choiceCarried?: boolean; actions: unknown[] };
}

const HERE = import.meta.dirname;
const verified = new Map(
  (JSON.parse(readFileSync(join(HERE, "results", "verify.json"), "utf8")) as Verified[]).map((entry) => [entry.id, entry]),
);
const samples = readdirSync(join(HERE, "samples"))
  .filter((name) => name.endsWith(".jsonl") && !name.startsWith("00-"))
  .flatMap((name) =>
    readFileSync(join(HERE, "samples", name), "utf8")
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line) as Sample)
      .map((sample) => ({ ...sample, structure: analyse(sample.surface, sample.inputId, sample.messages), run: name.replace(/\.jsonl$/, "") })),
  );

const MARKDOWN = /(\*\*|^#{1,3} |\n- |\n\d\. )/m;

function textStrings(messages: unknown[]) {
  return extract(messages)
    .components.filter((component) => component.component === "Text" && typeof component.text === "string")
    .map((component) => component.text as string);
}

function group(sample: (typeof samples)[number]) {
  const base = sample.run.replace(/-r\d$/, "");
  return `${base} | ${sample.format}`;
}

const rows = new Map<string, (typeof samples)[number][]>();
for (const sample of samples) {
  const key = `${group(sample)} | ${sample.surface}`;
  rows.set(key, [...(rows.get(key) ?? []), sample]);
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / Math.max(values.length, 1);
const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
};

function tripOk(sample: (typeof samples)[number]) {
  const trip = verified.get(sample.id)?.roundTrip;
  if (!trip) return false;
  const textsOk = trip.carried === trip.filled.length && trip.actions.length === 1;
  return textsOk && (trip.choicePicked ? trip.choiceCarried === true : true);
}

console.log("| run | format | surface | n | valid | renders | fits task | round-trip | custom used | markdown in Text | out tok (mean) | in tok (mean) | latency p50 ms | cost/call $ |");
console.log("|---|---|---|---|---|---|---|---|---|---|---|---|---|---|");
for (const [key, list] of [...rows.entries()].sort()) {
  const n = list.length;
  const count = (predicate: (sample: (typeof samples)[number]) => boolean) => `${list.filter(predicate).length}/${n}`;
  const surface = list[0].surface;
  console.log(
    [
      key,
      n,
      count((sample) => sample.valid),
      count((sample) => verified.get(sample.id)?.renders === true),
      count((sample) => sample.structure.fitsTask),
      surface === "prep-brief" ? "n/a" : count(tripOk),
      list[0].catalog === "custom"
        ? count((sample) => sample.structure.usesCustom.length > 0 || (surface === "answer-input" && !sample.inputId.includes("behavioural")))
        : "n/a",
      count((sample) => textStrings(sample.messages).some((text) => MARKDOWN.test(text))),
      Math.round(mean(list.map((sample) => sample.usage?.completionTokens ?? 0))),
      Math.round(mean(list.map((sample) => sample.usage?.promptTokens ?? 0))),
      median(list.map((sample) => sample.latencyMs ?? 0)),
      mean(list.map((sample) => sample.usage?.costUsd ?? 0)).toFixed(4),
    ].join(" | ").replace(/^/, "| ") + " |",
  );
}

console.log("\nFailures:");
for (const sample of samples) {
  const v = verified.get(sample.id);
  const problems = [
    sample.valid ? "" : `invalid: ${sample.parseError?.slice(0, 140)}`,
    sample.valid && !v?.renders ? "valid but did not render" : "",
    sample.valid && !sample.structure.fitsTask ? `misfit: ${sample.structure.notes.join("; ")}` : "",
    sample.valid && sample.surface !== "prep-brief" && !tripOk(sample) ? `round-trip: ${JSON.stringify(v?.roundTrip ? { carried: v.roundTrip.carried, filled: v.roundTrip.filled.length, choice: v.roundTrip.choiceCarried, actions: v.roundTrip.actions.length } : null)}` : "",
  ].filter(Boolean);
  if (problems.length) console.log(`- ${sample.id}: ${problems.join(" | ")}`);
}
const total = samples.reduce((sum, sample) => sum + (sample.usage?.costUsd ?? 0), 0);
console.log(`\nsamples: ${samples.length}, cost in samples: $${total.toFixed(4)}`);
