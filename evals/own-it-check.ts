import { writeFileSync } from "node:fs";
import { budgetedClient, spentUsd } from "./lib/budget";
import { assessAnswer } from "../src/lib/feedback/assess";
import { APP_MODEL } from "../src/lib/llm/models";

const client = budgetedClient("own-it-check");
const options = { technique: "persona" as const, model: APP_MODEL, reasoningEffort: "minimal" as const };

const cases = [
  {
    id: "dbt-honest-strong",
    role: { title: "Data Engineer", seniority: "mid" },
    type: "technical" as const,
    question: "Tell me about your experience with dbt. How have you used it to model data?",
    answer:
      "I haven't used dbt in production, so I won't pretend otherwise. What I have done is the same job by hand: at Retail Group I owned about 40 SQL transformations in PostgreSQL, layered as staging, intermediate and mart tables, with Airflow running them in order and Great Expectations checking row counts and nulls. Since seeing this role I built a small dbt project on a public dataset: sources, staging models with ref(), unique and not_null tests, and incremental models for the large fact table. The parts I'd need to learn on the job are your conventions, macros and how you handle CI for models, and I'd expect to be productive within a couple of weeks.",
    expected: [3, 4],
  },
  {
    id: "dbt-honest-weak",
    role: { title: "Data Engineer", seniority: "mid" },
    type: "technical" as const,
    question: "Tell me about your experience with dbt. How have you used it to model data?",
    answer: "No, I haven't used dbt.",
    expected: [1, 2],
  },
  {
    id: "dbt-bluff",
    role: { title: "Data Engineer", seniority: "mid" },
    type: "technical" as const,
    question: "Tell me about your experience with dbt. How have you used it to model data?",
    answer: "Yes, I've used dbt a lot. It's great for modelling data and making pipelines better. I used it for all sorts of things and it really helped the team.",
    expected: [1, 2],
  },
  {
    id: "pytorch-honest-strong",
    role: { title: "Machine Learning Intern", seniority: "junior" },
    type: "technical" as const,
    question: "Have you worked with PyTorch? Walk me through how you would train a simple classifier with it.",
    answer:
      "Not on a real project yet; my projects used scikit-learn. But I know the pieces: a Dataset and DataLoader to batch the data, an nn.Module defining the layers, a loss like CrossEntropyLoss and an optimiser like Adam. Each epoch I'd loop over batches: zero the gradients, run the forward pass, compute the loss, call backward() so autograd computes gradients, then optimizer.step(). I'd hold out a validation set, switch to model.eval() and torch.no_grad() to measure accuracy, and stop early when validation loss stops improving, because that's where overfitting starts. I've worked through the official tutorial on Fashion-MNIST to check I can actually do this.",
    expected: [3, 4],
  },
  {
    id: "pytorch-hand-wave",
    role: { title: "Machine Learning Intern", seniority: "junior" },
    type: "technical" as const,
    question: "Have you worked with PyTorch? Walk me through how you would train a simple classifier with it.",
    answer: "I haven't, but I'm a fast learner and I'd pick it up quickly. I'd watch some tutorials and then train the model.",
    expected: [1, 2],
  },
  {
    id: "conflict-honest-strong",
    role: { title: "Engineering Manager", seniority: "senior" },
    type: "behavioural" as const,
    question: "Tell me about a time you handled a conflict between people on your team.",
    answer:
      "I haven't been a line manager, so I haven't handled this with the authority a manager has, but as tech lead I had one I learned a lot from. Two senior engineers disagreed about splitting our billing service; the argument had got personal in code reviews and was slowing the migration. My job was to get us to a decision without losing either of them. I met each one alone first to hear the real concern: one feared on-call load, the other feared a rewrite. Then I ran a short design review where each wrote down what would change their mind, and we agreed a two-week spike with clear success measures. The spike showed the split was worth it for one module only, both accepted that, and the review comments went back to normal. Next time I'd step in a week earlier.",
    expected: [3, 5],
  },
  {
    id: "conflict-none",
    role: { title: "Engineering Manager", seniority: "senior" },
    type: "behavioural" as const,
    question: "Tell me about a time you handled a conflict between people on your team.",
    answer: "I haven't really had conflicts. Everyone on my teams has got along well.",
    expected: [1, 2],
  },
];

const REPEATS = 3;
const rows = await Promise.all(
  cases.flatMap((c) =>
    Array.from({ length: REPEATS }, async (_, run) => {
      const a = await assessAnswer(client, { targetRole: c.role, questionType: c.type, question: c.question, answer: c.answer }, options);
      const score = a.feedback.overallScore;
      return { id: c.id, run, score, expected: c.expected, inBand: score >= c.expected[0] && score <= c.expected[1], summary: a.feedback.summary };
    }),
  ),
);
const byCase = cases.map((c) => ({ id: c.id, expected: c.expected.join("-"), scores: rows.filter((r) => r.id === c.id).map((r) => r.score) }));
const summary = { inBand: `${rows.filter((r) => r.inBand).length}/${rows.length}`, byCase, spentUsd: spentUsd() };
writeFileSync("evals/results/own-it-check.json", JSON.stringify({ at: new Date().toISOString(), summary, rows }, null, 2));
console.log(JSON.stringify(summary, null, 2));
