import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { z } from "zod/v4";
import { budgetedClient } from "./lib/budget";
import { GoldenSet } from "./golden/schema";
import type { ChatModel } from "../src/lib/llm/models";

const { values } = parseArgs({
  options: {
    run: { type: "string" },
    a: { type: "string" },
    b: { type: "string" },
    judge: { type: "string", default: "anthropic/claude-sonnet-5.5" },
  },
});
if (!values.run || !values.a || !values.b) throw new Error("Usage: --run <runId> --a <technique> --b <technique>");

const golden = new Map(
  GoldenSet.parse(JSON.parse(readFileSync(join(import.meta.dirname, "golden", "answers.json"), "utf8"))).map((g) => [g.id, g]),
);
const rows = readFileSync(join(import.meta.dirname, "results", "runs", values.run, "outputs.jsonl"), "utf8")
  .split("\n")
  .filter(Boolean)
  .map((l) => JSON.parse(l))
  .filter((r) => r.ok && r.repeat === 0);
const pick = (technique: string, itemId: string) => rows.find((r) => r.technique === technique && r.itemId === itemId)?.feedback;

const Verdict = z.object({
  reasoning: z.string(),
  winner: z.enum(["first", "second", "tie"]),
});

const SYSTEM = `You compare two pieces of feedback on the same interview answer and decide which would help the candidate more in their next interview.
Judge only the feedback text, not the numeric scores. Prefer feedback that:
1. is specific to this answer (refers to what the candidate actually said),
2. is actionable (says exactly what to change),
3. is faithful (claims nothing about the answer that is not in it),
4. is concise.
Length alone is not a reason to prefer one. The order in which they are shown means nothing.
Reason in at most 80 words first, then give the winner: "first", "second" or "tie".`;

const client = budgetedClient(`judge:${values.a}-vs-${values.b}`);
const results: Array<{ itemId: string; winner: string; shownFirst: string; reasoning: string }> = [];
const ids = [...golden.keys()];
const failures: string[] = [];
await Promise.all(
  ids.map(async (itemId, index) => {
    const fa = pick(values.a!, itemId);
    const fb = pick(values.b!, itemId);
    if (!fa || !fb) return;
    const aFirst = index % 2 === 0;
    const [first, second] = aFirst ? [fa, fb] : [fb, fa];
    const item = golden.get(itemId)!;
    const strip = (f: Record<string, unknown>) => ({ strengths: f.strengths, improvements: f.improvements, summary: f.summary, star: f.star, rubric: f.rubric });
    const response = await client.chat({
      model: values.judge as ChatModel,
      temperature: 0,
      maxTokens: 2000,
      messages: [
        { role: "system", content: SYSTEM },
        {
          role: "user",
          content: `Question: ${item.question}\n\n<candidate_answer>\n${item.answer}\n</candidate_answer>\n\n<first_feedback>\n${JSON.stringify(strip(first))}\n</first_feedback>\n\n<second_feedback>\n${JSON.stringify(strip(second))}\n</second_feedback>`,
        },
      ],
      responseFormat: { type: "json_schema", json_schema: { name: "verdict", strict: true, schema: z.toJSONSchema(Verdict, { target: "draft-7" }) as Record<string, unknown> } },
    });
    const parsed = Verdict.safeParse((() => { try { return JSON.parse(response.content); } catch { return null; } })());
    if (!parsed.success) {
      failures.push(itemId);
      return;
    }
    const verdict = parsed.data;
    const winner = verdict.winner === "tie" ? "tie" : (verdict.winner === "first") === aFirst ? values.a! : values.b!;
    results.push({ itemId, winner, shownFirst: aFirst ? values.a! : values.b!, reasoning: verdict.reasoning });
  }),
);

const count = (w: string) => results.filter((r) => r.winner === w).length;
const firstWins = results.filter((r) => r.winner === r.shownFirst).length;
const summary = {
  run: values.run,
  judge: values.judge,
  comparisons: results.length,
  [values.a]: count(values.a),
  [values.b]: count(values.b),
  tie: count("tie"),
  unparseable: failures,
  positionBias: `${firstWins} of ${results.length - count("tie")} decisive verdicts went to the feedback shown first`,
};
writeFileSync(
  join(import.meta.dirname, "results", `judge-${values.a}-vs-${values.b}.json`),
  JSON.stringify({ summary, results: results.sort((x, y) => x.itemId.localeCompare(y.itemId)) }, null, 2),
);
console.log(summary);
