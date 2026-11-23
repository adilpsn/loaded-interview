import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { AnswerFeedback } from "../../src/lib/feedback/schema";
import { FEW_SHOT_EXAMPLES } from "../../src/lib/feedback/examples";
import { GoldenSet } from "./schema";

const errors: string[] = [];
const check = (ok: boolean, message: string) => {
  if (!ok) errors.push(message);
};

const here = dirname(fileURLToPath(import.meta.url));
const raw = JSON.parse(readFileSync(join(here, "answers.json"), "utf8"));
const parsed = GoldenSet.safeParse(raw);
if (!parsed.success) {
  console.error(parsed.error.issues);
  process.exit(1);
}
const items = parsed.data;

check(items.length === 30, `expected 30 items, got ${items.length}`);
const behavioural = items.filter((i) => i.questionType === "behavioural").length;
check(behavioural === 15, `expected 15 behavioural items, got ${behavioural}`);
check(new Set(items.map((i) => i.id)).size === items.length, "ids are not unique");

for (const item of items) {
  check(
    (item.label.star !== null) === (item.questionType === "behavioural"),
    `${item.id}: star must be non-null iff behavioural`,
  );
  const words = item.answer.trim().split(/\s+/).length;
  check(words >= 30 && words <= 250, `${item.id}: answer has ${words} words, expected 30 to 250`);
}

const golden = new Set(items.map((i) => i.question.toLowerCase().trim()));
FEW_SHOT_EXAMPLES.forEach((example, index) => {
  const result = AnswerFeedback.safeParse(example.feedback);
  check(result.success, `example ${index}: ${result.error?.message ?? ""}`);
  const fb = example.feedback;
  const isBehavioural = fb.questionType === "behavioural";
  check((fb.star !== null) === isBehavioural, `example ${index}: star must be non-null iff behavioural`);
  check((fb.rubric !== null) === !isBehavioural, `example ${index}: rubric must be non-null iff technical`);
  if (fb.rubric) {
    const criteria = new Set(fb.rubric.map((r) => r.criterion));
    check(criteria.size === 4 && fb.rubric.length === 4, `example ${index}: rubric must have all 4 criteria once`);
  }
  check(fb.strengths.length <= 3, `example ${index}: at most 3 strengths`);
  check(fb.improvements.length <= 3, `example ${index}: at most 3 improvements`);
  check(!golden.has(example.question.toLowerCase().trim()), `example ${index}: question leaks into golden set`);
});
check(FEW_SHOT_EXAMPLES.length === 3, `expected 3 few-shot examples, got ${FEW_SHOT_EXAMPLES.length}`);

const emDash = String.fromCharCode(0x2014);
check(!JSON.stringify(raw).includes(emDash), "answers.json contains an em dash");
check(!JSON.stringify(FEW_SHOT_EXAMPLES).includes(emDash), "examples contain an em dash");

const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
for (const item of items) distribution[item.label.overallScore]++;
const tags: Record<string, number> = {};
for (const item of items) for (const tag of item.tags) tags[tag] = (tags[tag] ?? 0) + 1;

console.log("Score distribution:", distribution);
console.log("Tag counts:", tags);

if (errors.length > 0) {
  console.error(`\n${errors.length} problem(s):`);
  for (const e of errors) console.error(`- ${e}`);
  process.exit(1);
}
console.log(`\nOK: ${items.length} items (${behavioural} behavioural, ${items.length - behavioural} technical), ${FEW_SHOT_EXAMPLES.length} examples`);
