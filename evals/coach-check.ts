import { writeFileSync } from "node:fs";
import golden from "./golden/answers.json" with { type: "json" };
import { budgetedClient, spentUsd } from "./lib/budget";
import { assessAnswer } from "../src/lib/feedback/assess";
import { APP_MODEL } from "../src/lib/llm/models";
import { decideFollowUp, writeStrongerAnswer } from "../src/lib/interview/coach";

const budgeted = budgetedClient("coach-check");
let strongerCalls = 0;
const client: typeof budgeted = {
  ...budgeted,
  chat: (request) => {
    if (request.responseFormat?.type === "json_schema" && request.responseFormat.json_schema.name === "stronger_answer") strongerCalls++;
    return budgeted.chat(request);
  },
};
const options = { technique: "persona" as const, model: APP_MODEL, reasoningEffort: "minimal" as const };
const numbers = (text: string) => new Set(text.match(/\d+(?:[.,]\d+)?/g) ?? []);

const rows = await Promise.all(
  golden.map(async (item) => {
    const role = `${item.targetRole.title} (${item.targetRole.seniority})`;
    const input = { role, questionType: item.questionType as "behavioural" | "technical", question: item.question, answer: item.answer };
    const assessmentInput = { targetRole: item.targetRole, questionType: input.questionType, question: item.question, answer: item.answer };
    const [followUp, original] = await Promise.all([decideFollowUp(client, input), assessAnswer(client, assessmentInput, options)]);
    const stronger = await writeStrongerAnswer(client, input, original.feedback);
    const rescored = await assessAnswer(client, { ...assessmentInput, answer: stronger.answer }, options);
    const before = numbers(item.answer);
    const invented = [...numbers(stronger.answer)].filter((n) => !before.has(n));
    return {
      id: item.id,
      golden: item.label.overallScore,
      followUp: followUp.followUp,
      scoreBefore: original.feedback.overallScore,
      scoreStronger: rescored.feedback.overallScore,
      placeholders: (stronger.answer.match(/\[[^\]]+\]/g) ?? []).length,
      words: stronger.answer.split(/\s+/).length,
      invented,
      stronger: stronger.answer,
    };
  }),
);

const byBand = (low: number, high: number) => rows.filter((r) => r.golden >= low && r.golden <= high);
const rate = (list: typeof rows) => `${list.filter((r) => r.followUp).length}/${list.length}`;
const summary = {
  followUpAsked: { "golden 1-2": rate(byBand(1, 2)), "golden 3": rate(byBand(3, 3)), "golden 4-5": rate(byBand(4, 5)) },
  strongerNotLower: `${rows.filter((r) => r.scoreStronger >= r.scoreBefore).length}/${rows.length}`,
  meanScoreBefore: rows.reduce((s, r) => s + r.scoreBefore, 0) / rows.length,
  meanScoreStronger: rows.reduce((s, r) => s + r.scoreStronger, 0) / rows.length,
  wordsRange: [Math.min(...rows.map((r) => r.words)), Math.max(...rows.map((r) => r.words))],
  placeholders: { max: Math.max(...rows.map((r) => r.placeholders)), overThree: rows.filter((r) => r.placeholders > 3).map((r) => r.id), rewritesAsked: strongerCalls - rows.length },
  withInventedNumbers: rows.filter((r) => r.invented.length).map((r) => ({ id: r.id, invented: r.invented })),
  spentUsd: spentUsd(),
};
writeFileSync("evals/results/coach-check.json", JSON.stringify({ summary, rows }, null, 2));
console.log(JSON.stringify(summary, null, 2));
