import { writeFileSync } from "node:fs";
import { z } from "zod/v4";
import golden from "./golden/briefs.json" with { type: "json" };
import { budgetedClient, spentUsd } from "./lib/budget";
import { analyseRole } from "../src/lib/brief/analyse";
import { toJsonSchema, type Requirement } from "../src/lib/brief/schema";
import { assessAnswer } from "../src/lib/feedback/assess";
import { APP_MODEL } from "../src/lib/llm/models";
import { planQuestions, type PlanRequirement, type PlannedQuestion } from "../src/lib/interview/plan";

const client = budgetedClient("plan-check");
const options = { technique: "persona" as const, model: APP_MODEL, reasoningEffort: "minimal" as const };

async function json<T>(schema: z.ZodType<T>, name: string, system: string, user: string): Promise<T> {
  const result = await client.chat({
    model: APP_MODEL,
    reasoningEffort: "minimal",
    maxTokens: 1500,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    responseFormat: { type: "json_schema", json_schema: { name, strict: true, schema: toJsonSchema(schema) } },
  });
  return schema.parse(JSON.parse(result.content));
}

const OnSkill = z.object({ reason: z.string(), testsSkill: z.boolean(), asksAboutOwnExperience: z.boolean() });
const judge = (q: PlannedQuestion, r: Requirement) =>
  json(
    OnSkill,
    "on_skill",
    "You review interview questions. Say whether the question mainly tests the named skill (not just mentions it), and whether it asks the candidate directly about their own experience with that skill.",
    `Skill: ${r.skill} (the ad says: ${r.adSays})\nQuestion: ${q.question}`,
  );

const Answer = z.object({ answer: z.string() });
const STRONG = {
  technical:
    "Write the spoken interview answer of a strong candidate who has NOT used this skill. They say so plainly, then connect the most relevant real experience from their CV (no invented facts or numbers), and say concretely how they would close the gap. 120 to 180 words, first person.",
  behavioural:
    "Write the spoken interview answer of a strong candidate whose CV doesn't show this skill formally. They say so briefly, then tell one specific, smaller real story that fits (situation, what they did, the result), using context from their CV and plausible everyday detail but no invented metrics. 120 to 180 words, first person.",
};
const honest = (q: PlannedQuestion, r: Requirement, cv: string, strong: boolean) =>
  json(
    Answer,
    "answer",
    strong ? STRONG[r.kind] : "Write the spoken interview answer of a candidate who has NOT done this and says only that, in one short sentence.",
    `Skill: ${r.skill}\nQuestion: ${q.question}\n\nCV:\n${cv}`,
  );

const asPlan = (reqs: Requirement[]): PlanRequirement[] =>
  reqs.map((r) => ({ id: r.id, skill: r.skill, adSays: r.adSays, weight: r.weight, kind: r.kind, standing: r.cv?.verdict ?? null }));

const rows = await Promise.all(
  golden.map(async (item) => {
    const { brief } = await analyseRole(client, { job: item.job, cv: item.cv });
    const reqs = brief.requirements;
    const base = { jobDescription: item.job, roleTitle: null, seniority: null, cv: item.cv, difficulty: "medium" as const, requirements: asPlan(reqs) };
    const gap = reqs.find((r) => r.cv?.verdict === "not_shown");
    const [full, focus] = await Promise.all([
      planQuestions(client, { ...base, persona: "technical", questionCount: 5 }),
      gap ? planQuestions(client, { ...base, persona: gap.kind === "behavioural" ? "hr" : "technical", questionCount: 3, focus: gap.id }) : null,
    ]);
    const judged = async (questions: PlannedQuestion[]) =>
      Promise.all(
        questions.map(async (q) => {
          const r = reqs.find((x) => x.id === q.requirementId);
          return { question: q.question, type: q.type, skill: r?.skill ?? null, verdict: r ? await judge(q, r) : null };
        }),
      );
    const fullJudged = await judged(full.plan.questions);
    const focusJudged = focus ? await judged(focus.plan.questions) : [];
    let ownIt = null;
    if (gap && focus) {
      const i = focusJudged.findIndex((q) => q.verdict?.asksAboutOwnExperience);
      if (i >= 0) {
        const q = focus.plan.questions[i];
        const [strong, weak] = await Promise.all([honest(q, gap, item.cv, true), honest(q, gap, item.cv, false)]);
        const grade = (answer: string) =>
          assessAnswer(client, { targetRole: { title: brief.targetRole.title, seniority: "mid" }, questionType: q.type, question: q.question, answer }, options).then((a) => a.feedback.overallScore);
        const [strongScore, weakScore] = await Promise.all([grade(strong.answer), grade(weak.answer)]);
        ownIt = { skill: gap.skill, kind: gap.kind, question: q.question, type: q.type, strongScore, weakScore, strong: strong.answer, weak: weak.answer };
      }
    }
    return { id: item.id, fullJudged, focusJudged, ownIt, untaggedFull: full.plan.questions.filter((q) => !q.requirementId).length };
  }),
);

const tagged = rows.flatMap((r) => r.fullJudged.filter((q) => q.verdict));
const focusQs = rows.flatMap((r) => r.focusJudged);
const own = rows.map((r) => r.ownIt).filter((o) => o !== null);
const summary = {
  fullQuestions: rows.reduce((s, r) => s + r.fullJudged.length, 0),
  fullUntagged: rows.reduce((s, r) => s + r.untaggedFull, 0),
  fullOnSkill: `${tagged.filter((q) => q.verdict!.testsSkill).length}/${tagged.length}`,
  focusOnSkill: `${focusQs.filter((q) => q.verdict?.testsSkill).length}/${focusQs.length}`,
  focusSetsWithDirectQuestion: `${own.length}/${rows.filter((r) => r.focusJudged.length).length}`,
  directQuestions: own.map((o) => `${o.kind} skill, ${o.type} question: strong ${o.strongScore}, weak ${o.weakScore}`),
  spentUsd: spentUsd(),
};
writeFileSync("evals/results/plan-check.json", JSON.stringify({ at: new Date().toISOString(), summary, rows }, null, 2));
console.log(JSON.stringify(summary, null, 2));
