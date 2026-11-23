import type { SurfaceKind } from "../../src/lib/a2ui/sample";

export interface SpikeInput {
  id: string;
  surface: SurfaceKind;
  text: string;
}

const prepBrief: SpikeInput[] = [
  {
    id: "a1-ml-platform",
    surface: "prep-brief",
    text: `Senior Machine Learning Platform Engineer, Northwind Health (Berlin, hybrid).
We are building the platform that lets 40 data scientists train, evaluate and ship clinical NLP models safely. You will own our feature store and model registry, harden our Kubernetes-based training pipelines, and set up offline and online evaluation for LLM-based summarisation of patient notes. Requirements: 5+ years of backend or ML infrastructure experience, strong Python, Kubernetes, Terraform, experience with MLflow or a similar registry, and a track record of making systems observable. Nice to have: experience with HIPAA or GDPR constraints, Ray, vector databases. You will mentor two mid-level engineers.`,
  },
  {
    id: "a2-frontend-ai",
    surface: "prep-brief",
    text: `Frontend Engineer (AI product), Lumen Docs, remote in Europe.
Lumen Docs is an AI writing assistant used by 200k teams. We need a frontend engineer to build streaming chat and inline-suggestion experiences in React and TypeScript, keep the editor fast with large documents, and run A/B tests on AI features with the product team. You have 3+ years with React, care about accessibility and performance budgets, and have shipped at least one feature that streams model output to users. Bonus: ProseMirror or Lexical, Next.js, experience designing UI for uncertain or wrong model answers.`,
  },
  {
    id: "a3-ai-research-eng",
    surface: "prep-brief",
    text: `Research Engineer, Evaluations, Halcyon AI (London).
Join the evaluations team that decides whether our frontier models are ready to ship. You will design benchmark suites for reasoning and tool use, build LLM-as-judge pipelines and measure their agreement with human raters, and investigate regressions across model checkpoints. We look for strong Python and statistics, experience running large experiments on GPU clusters, and clear writing. A PhD is not required. Publications or open-source eval tooling are a plus.`,
  },
  {
    id: "a4-junior-backend",
    surface: "prep-brief",
    text: `Junior Backend Developer, Parcelly (Amsterdam).
Parcelly routes 2 million parcels a day. Our backend team (Go and PostgreSQL) is hiring a junior developer to work on the pricing service and on our new LLM-powered support triage that classifies customer emails. You know one backend language well, understand SQL and REST, and are curious about how to test code that calls an LLM. We offer a structured mentoring programme and pair programming every week.`,
  },
];

const answerInput: SpikeInput[] = [
  {
    id: "b1-behavioural-conflict",
    surface: "answer-input",
    text: `Question type: behavioural.
Interviewer Persona: HR.
Target Role: Senior Machine Learning Platform Engineer.
Question: Tell me about a time you disagreed with a data scientist about how a model should be deployed. What happened and what did you do?`,
  },
  {
    id: "b2-choice-rag",
    surface: "answer-input",
    text: `Question type: technical, pick the best approach.
Interviewer Persona: Technical.
Target Role: AI Engineer.
Question: Your RAG assistant answers questions about a 50k-page internal wiki, and users complain that answers cite outdated pages. Which approach would you try first: (1) re-rank retrieved chunks by recency, (2) re-embed the whole corpus with a larger embedding model, (3) add page-level metadata filters and a freshness index, (4) fine-tune the generator on recent pages? Explain your pick.`,
  },
  {
    id: "b3-technical-free",
    surface: "answer-input",
    text: `Question type: technical.
Interviewer Persona: Technical.
Target Role: Frontend Engineer (AI product).
Question: How would you render a streaming model response in React so the page stays responsive when the answer is 20k tokens long?`,
  },
  {
    id: "b4-behavioural-failure",
    surface: "answer-input",
    text: `Question type: behavioural.
Interviewer Persona: Technical.
Target Role: Research Engineer, Evaluations.
Question: Describe an experiment you ran whose results turned out to be wrong. How did you find out, and what did you change afterwards?`,
  },
];

const setupConfirm: SpikeInput[] = [
  {
    id: "c1-staff-applied-ai",
    surface: "setup-confirm",
    text: `Staff Applied AI Engineer at Corvid Labs (Munich or remote).
Corvid Labs builds agents that reconcile invoices for mid-size companies. As a Staff engineer you will set the technical direction for our agent platform: tool-calling orchestration, evaluation harnesses, prompt and model versioning, and cost controls. You bring 8+ years of software engineering, deep TypeScript or Python, production experience with LLM APIs, and experience leading cross-team designs.`,
  },
  {
    id: "c2-data-engineer",
    surface: "setup-confirm",
    text: `We're hiring! Data Engineer (mid-level) - Fjord Energy, Oslo.
Help us build pipelines that turn smart meter readings into forecasts. Stack: Airflow, dbt, Snowflake, Kafka. You'll partner with our ML team to serve features for demand forecasting models. 3+ years of data engineering, solid SQL, Python. Nice: Spark, streaming experience.`,
  },
  {
    id: "c3-ml-intern",
    surface: "setup-confirm",
    text: `Internship: Machine Learning (6 months), Quillon Robotics, Zurich.
Work with our perception team on dataset curation and training of small vision-language models for warehouse robots. You are a Master's student in CS or a related field, comfortable with PyTorch and Linux, and interested in multimodal models.`,
  },
  {
    id: "c4-eng-manager",
    surface: "setup-confirm",
    text: `Engineering Manager, Search & Recommendations
Company: Tessellate (fashion marketplace), Paris
You'll lead a team of 7 engineers working on semantic search, ranking models and the recommendation APIs. Must have: 2+ years managing engineers, a background in backend or ML engineering, experience with A/B testing at scale. Elasticsearch/OpenSearch and embeddings-based retrieval experience is a strong plus.`,
  },
];

export const INPUTS: SpikeInput[] = [...prepBrief, ...answerInput, ...setupConfirm];
