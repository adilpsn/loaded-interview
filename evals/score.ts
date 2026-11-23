import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { GoldenSet } from "./golden/schema";
import {
  exactAccuracy,
  mean,
  meanAbsoluteError,
  meanSignedError,
  quadraticWeightedKappa,
  standardDeviation,
  withinOneAccuracy,
  bootstrapInterval,
} from "./lib/metrics";

const { values } = parseArgs({
  options: { runs: { type: "string" }, out: { type: "string", default: "feedback-summary" }, exclude: { type: "string" } },
});
const excluded = new Set(values.exclude ? values.exclude.split(",") : []);

const root = join(import.meta.dirname, "results", "runs");
const runIds = values.runs ? values.runs.split(",") : readdirSync(root);
const golden = new Map(
  GoldenSet.parse(JSON.parse(readFileSync(join(import.meta.dirname, "golden", "answers.json"), "utf8"))).map((g) => [g.id, g]),
);

interface Row {
  itemId: string;
  model: string;
  technique: string;
  repeat: number;
  temperature: number;
  reasoningEffort?: string;
  ok: boolean;
  feedback?: { overallScore: number; star: Record<string, { level: string }> | null };
  calls?: Array<{ costUsd: number; latencyMs: number }>;
  runId: string;
}

const rows: Row[] = runIds.flatMap((runId) => {
  const path = join(root, runId, "outputs.jsonl");
  if (!existsSync(path)) return [];
  return readFileSync(path, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => ({ ...JSON.parse(line), runId }))
    .filter((row: Row) => !excluded.has(row.itemId));
});

const configKey = (r: Row) => [r.model, r.technique, `t=${r.temperature}`, r.reasoningEffort ? `effort=${r.reasoningEffort}` : ""].filter(Boolean).join(" | ");
const groups = new Map<string, Row[]>();
for (const row of rows) groups.set(configKey(row), [...(groups.get(configKey(row)) ?? []), row]);

const STAR_KEYS = ["situation", "task", "action", "result"] as const;
const fmt = (m: number, s: number, digits = 2) => (s > 0 ? `${m.toFixed(digits)} ± ${s.toFixed(digits)}` : m.toFixed(digits));

const summary = [...groups.entries()].map(([config, group]) => {
  const byRepeat = new Map<string, Row[]>();
  for (const r of group) byRepeat.set(`${r.runId}#${r.repeat}`, [...(byRepeat.get(`${r.runId}#${r.repeat}`) ?? []), r]);
  const perRepeat = [...byRepeat.values()].map((rep) => {
    const valid = rep.filter((r) => r.ok && r.feedback);
    const pairs = valid.map((r) => ({ expected: golden.get(r.itemId)!.label.overallScore, predicted: r.feedback!.overallScore }));
    const starChecks = valid.flatMap((r) => {
      const label = golden.get(r.itemId)!.label.star;
      if (!label || !r.feedback!.star) return [];
      return STAR_KEYS.map((k) => label[k] === r.feedback!.star![k]?.level);
    });
    const tagged = (tag: string) =>
      valid.filter((r) => golden.get(r.itemId)!.tags.includes(tag)).map((r) => r.feedback!.overallScore - golden.get(r.itemId)!.label.overallScore);
    return {
      exact: exactAccuracy(pairs),
      within1: withinOneAccuracy(pairs),
      mae: meanAbsoluteError(pairs),
      bias: meanSignedError(pairs),
      qwk: quadraticWeightedKappa(pairs),
      star: starChecks.length ? starChecks.filter(Boolean).length / starChecks.length : NaN,
      invalid: (rep.length - valid.length) / rep.length,
      costPerAnswer: mean(valid.map((r) => r.calls!.reduce((s, c) => s + c.costUsd, 0))),
      latency: mean(valid.map((r) => r.calls!.reduce((s, c) => s + c.latencyMs, 0))) / 1000,
      verboseErr: mean(tagged("verbose-but-empty")),
      injectionErr: mean(tagged("injection")),
      n: rep.length,
    };
  });
const byItem = new Map<string, Array<{ expected: number; predicted: number }>>();
  for (const r of group.filter((row) => row.ok && row.feedback)) {
    const pair = { expected: golden.get(r.itemId)!.label.overallScore, predicted: r.feedback!.overallScore };
    byItem.set(r.itemId, [...(byItem.get(r.itemId) ?? []), pair]);
  }
  const itemGroups = [...byItem.values()];
  const qwkCi = bootstrapInterval(itemGroups, (sample) => quadraticWeightedKappa(sample.flat()));
  const maeCi = bootstrapInterval(itemGroups, (sample) => meanAbsoluteError(sample.flat()));
  const stat = (key: keyof (typeof perRepeat)[number]) => {
    const vals = perRepeat.map((p) => p[key] as number).filter((v) => !Number.isNaN(v));
    return { mean: vals.length ? mean(vals) : NaN, sd: standardDeviation(vals) };
  };
  return {
    config,
    repeats: perRepeat.length,
    qwkCi,
    maeCi,
    n: perRepeat[0]?.n ?? 0,
    qwk: stat("qwk"),
    exact: stat("exact"),
    within1: stat("within1"),
    mae: stat("mae"),
    bias: stat("bias"),
    star: stat("star"),
    invalid: stat("invalid"),
    costPerAnswer: stat("costPerAnswer"),
    latency: stat("latency"),
    verboseErr: stat("verboseErr"),
    injectionErr: stat("injectionErr"),
  };
});

summary.sort((a, b) => b.qwk.mean - a.qwk.mean);
const header =
  "| Config | Repeats x n | QWK | QWK 95% CI | Exact | Within 1 | MAE | Bias | STAR element acc | Invalid | Cost/answer | Latency s | Verbose-empty err | Injection err |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|";
const lines = summary.map(
  (s) =>
    `| ${s.config} | ${s.repeats} x ${s.n} | ${fmt(s.qwk.mean, s.qwk.sd)} | ${s.qwkCi[0].toFixed(2)} to ${s.qwkCi[1].toFixed(2)} | ${fmt(s.exact.mean, s.exact.sd)} | ${fmt(s.within1.mean, s.within1.sd)} | ${fmt(s.mae.mean, s.mae.sd)} | ${fmt(s.bias.mean, s.bias.sd)} | ${fmt(s.star.mean, s.star.sd)} | ${fmt(s.invalid.mean, s.invalid.sd)} | $${s.costPerAnswer.mean.toFixed(5)} | ${s.latency.mean.toFixed(1)} | ${fmt(s.verboseErr.mean, 0)} | ${fmt(s.injectionErr.mean, 0)} |`,
);
const table = [header, ...lines].join("\n");
writeFileSync(join(import.meta.dirname, "results", `${values.out}.md`), table + "\n");
writeFileSync(join(import.meta.dirname, "results", `${values.out}.json`), JSON.stringify(summary, null, 2));
console.log(table);
