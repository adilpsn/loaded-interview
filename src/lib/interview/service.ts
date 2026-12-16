import { analyseRole } from "../brief/analyse";
import { Standing, type SealedBrief } from "../brief/schema";
import { seal, unseal } from "../brief/seal";
import { assessAnswer } from "../feedback/assess";
import { classify } from "../guard/classify";
import { LIMITS, checkText } from "../guard/rules";
import { APP_MODEL } from "../llm/models";
import type { OpenRouterClient } from "../llm/openrouter";
import { AppError, logFailure } from "../server/errors";
import { decideFollowUp, writeStrongerAnswer, type CoachInput } from "./coach";
import { Difficulty, Persona, planQuestions, type PlanRequirement } from "./plan";
import type { AnswerRecord, Session, SessionStore } from "./store";

export const QUESTION_COUNTS = [3, 5, 8] as const;
export const FOCUS_QUESTION_COUNT = 3;
export const SESSION_SPEND_CAP_USD = 0.1;
export const ATTEMPTS_PER_QUESTION = 3;
export const TRIES_PER_QUESTION = 3;

export const SETUP_DECLINED = {
  off_topic: "That doesn't look like a job. Paste a job ad, or type a job title, and I'll plan the interview.",
  injection: "That text tries to give the app instructions, so it wasn't used. Paste the job ad itself, or type a job title.",
} as const;

export const CV_DECLINED = {
  off_topic: "That doesn't look like a CV. Paste your CV, or leave the field empty.",
  injection: "Your CV contains text that tries to give the app instructions, so it wasn't used. Remove that text, or leave the field empty.",
} as const;

export const ANSWER_DECLINED =
  "That doesn't look like an answer to this question, so it wasn't scored. Have a go at the question itself: even a rough answer gets useful feedback.";

export type PublicSession = Session;

function rule(result: ReturnType<typeof checkText>): string {
  if (!result.ok) throw new AppError(400, "invalid_input", result.message);
  return result.value;
}

function ensureBudget(session: Session) {
  if (session.costUsd >= SESSION_SPEND_CAP_USD) {
    throw new AppError(429, "session_cap", "This session has reached its spending limit. Start a new one.");
  }
}

function readJob(body: Record<string, unknown>) {
  let jobDescription: string | null = null;
  let roleTitle: string | null = null;
  let seniority: string | null = null;
  if (body.source === "paste") {
    jobDescription = rule(checkText(body.jobDescription, "The job description", LIMITS.jobDescription, 40));
  } else if (body.source === "role") {
    roleTitle = rule(checkText(body.roleTitle, "The job title", LIMITS.roleTitle, 2));
    seniority = body.seniority ? rule(checkText(body.seniority, "Seniority", LIMITS.seniority)) : null;
  } else {
    throw new AppError(400, "invalid_input", "Paste a job description or type a job title.");
  }
  return { jobDescription, roleTitle, seniority };
}

function readCv(body: Record<string, unknown>) {
  return typeof body.cv === "string" && body.cv.trim() ? rule(checkText(body.cv, "The CV", LIMITS.cv, 80)) : null;
}

async function guardCv(client: OpenRouterClient, cv: string | null) {
  if (!cv) return 0;
  const verdict = await classify(client, "cv", cv);
  if (verdict.label !== "on_topic") throw new AppError(422, `cv_${verdict.label}`, CV_DECLINED[verdict.label]);
  return verdict.costUsd;
}

async function guardJob(client: OpenRouterClient, job: ReturnType<typeof readJob>) {
  const verdict = await classify(client, "setup", job.jobDescription ?? `${job.roleTitle} ${job.seniority ?? ""}`.trim());
  if (verdict.label !== "on_topic") throw new AppError(422, verdict.label, SETUP_DECLINED[verdict.label]);
  return verdict.costUsd;
}

const jobText = (job: ReturnType<typeof readJob>) =>
  job.jobDescription ?? `Job title: ${job.roleTitle}\nSeniority: ${job.seniority ?? "not stated"}`;

export async function createBrief(client: OpenRouterClient, body: Record<string, unknown>) {
  const job = readJob(body);
  const cv = readCv(body);
  const [jobCost, cvCost] = await Promise.all([guardJob(client, job), guardCv(client, cv)]);
  const analysis = await analyseRole(client, { job: jobText(job), cv });
  const id = crypto.randomUUID();
  const createdAt = Date.now();
  const costUsd = jobCost + cvCost + analysis.costUsd;
  const sealed: SealedBrief = {
    v: 1,
    id,
    createdAt,
    job: jobText(job),
    targetRole: analysis.brief.targetRole,
    requirements: analysis.brief.requirements.map(({ cv: judgement, ...r }) => ({ ...r, verdict: judgement?.verdict ?? null })),
  };
  return { brief: { ...analysis.brief, id, createdAt, costUsd }, token: seal(sealed) };
}

function readRatings(body: Record<string, unknown>, brief: SealedBrief): Record<string, Standing> {
  const ratings: Record<string, Standing> = {};
  if (!body.ratings || typeof body.ratings !== "object") return ratings;
  for (const r of brief.requirements) {
    const value = Standing.safeParse((body.ratings as Record<string, unknown>)[r.id]);
    if (value.success) ratings[r.id] = value.data;
  }
  return ratings;
}

export async function startSession(client: OpenRouterClient, store: SessionStore, body: Record<string, unknown>) {
  const brief = body.briefToken === undefined ? null : unseal(body.briefToken);
  const focus = brief && typeof body.focus === "string" ? brief.requirements.find((r) => r.id === body.focus) : undefined;
  if (brief && body.focus !== undefined && !focus) throw new AppError(400, "invalid_input", "Unknown skill to practise.");

  const persona = Persona.safeParse(focus ? (focus.kind === "behavioural" ? "hr" : "technical") : body.persona);
  const difficulty = Difficulty.safeParse(body.difficulty);
  const questionCount = focus ? FOCUS_QUESTION_COUNT : Number(body.questionCount);
  if (!persona.success || !difficulty.success || (!focus && !QUESTION_COUNTS.includes(questionCount as 3))) {
    throw new AppError(400, "invalid_input", "Choose an interviewer, a difficulty and a number of questions.");
  }

  const job = brief ? { jobDescription: brief.job, roleTitle: null, seniority: null } : readJob(body);
  const cv = readCv(body);
  const [jobCost, cvCost] = await Promise.all([brief ? 0 : guardJob(client, job), guardCv(client, cv)]);

  let requirements: PlanRequirement[] | undefined;
  if (brief) {
    const ratings = readRatings(body, brief);
    requirements = brief.requirements.map((r) => ({
      id: r.id,
      skill: r.skill,
      adSays: r.adSays,
      weight: r.weight,
      kind: r.kind,
      standing: r.verdict ?? ratings[r.id] ?? null,
    }));
  }

  const { plan, costUsd } = await planQuestions(client, {
    ...job,
    cv,
    persona: persona.data,
    difficulty: difficulty.data,
    questionCount,
    requirements,
    focus: focus?.id,
  });
  const session: Session = {
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    persona: persona.data,
    difficulty: difficulty.data,
    targetRole: brief ? brief.targetRole : plan.targetRole,
    questions: plan.questions,
    answers: {},
    attempts: 0,
    usedCv: Boolean(cv) || Boolean(brief?.requirements.some((r) => r.verdict)),
    costUsd: jobCost + cvCost + costUsd,
    ...(brief ? { briefId: brief.id } : {}),
    ...(focus ? { focus: focus.id } : {}),
  };
  await store.save(session);
  return session;
}

export async function loadSession(store: SessionStore, id: string) {
  const session = await store.get(id);
  if (!session) throw new AppError(404, "not_found", "This session has expired. Start a new one.");
  return session;
}

const SESSION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export async function deleteSession(store: SessionStore, id: string) {
  if (!SESSION_ID.test(id)) throw new AppError(404, "not_found", "This session has expired. Start a new one.");
  await store.delete(id);
  return { deleted: true };
}

function roleOf(session: Session) {
  return `${session.targetRole.title} (${session.targetRole.seniority})`;
}

function findQuestion(session: Session, body: Record<string, unknown>) {
  const index = Number(body.index);
  const question = session.questions[index];
  if (!Number.isInteger(index) || !question) throw new AppError(400, "invalid_input", "Unknown question.");
  return { index, question };
}

function countAttempt(session: Session) {
  if (session.attempts >= session.questions.length * ATTEMPTS_PER_QUESTION) {
    throw new AppError(429, "attempt_cap", "Too many attempts in this session. Start a new one.");
  }
  ensureBudget(session);
  session.attempts += 1;
}

export async function answerQuestion(
  client: OpenRouterClient,
  store: SessionStore,
  id: string,
  body: Record<string, unknown>,
) {
  const session = await loadSession(store, id);
  const { index, question } = findQuestion(session, body);
  const existing = session.answers[index];
  if (existing && body.retry !== true) {
    throw new AppError(409, "already_answered", "This question already has an answer.");
  }
  if (existing && (existing.previous?.length ?? 0) + 1 >= TRIES_PER_QUESTION) {
    throw new AppError(429, "retry_cap", `You can answer each question at most ${TRIES_PER_QUESTION} times.`);
  }
  const answer = rule(checkText(body.answer, "Your answer", LIMITS.answer, 2));
  countAttempt(session);

  const verdict = await classify(client, "answer", answer, question.question);
  session.costUsd += verdict.costUsd;
  if (verdict.label === "off_topic") {
    await store.save(session);
    return { status: "declined" as const, message: ANSWER_DECLINED, session };
  }

  const input: CoachInput = {
    role: session.targetRole.title,
    questionType: question.type,
    question: question.question,
    answer,
  };
  const [assessment, followUp] = await Promise.all([
    assessAnswerFor(client, session, input),
    decideFollowUp(client, { ...input, role: roleOf(session) }).catch((error: unknown) => {
      logFailure("Follow-up decision failed; scoring without one", error);
      return { reason: "", followUp: null, costUsd: 0, latencyMs: 0 };
    }),
  ]);
  const costUsd = assessment.costUsd + followUp.costUsd;
  session.costUsd += costUsd;
  const record: AnswerRecord = {
    answer,
    feedback: assessment.feedback,
    injectionIgnored: verdict.label === "injection",
    costUsd: costUsd + verdict.costUsd,
    latencyMs: Math.max(assessment.latencyMs, followUp.latencyMs),
  };
  if (existing) {
    record.previous = [...(existing.previous ?? []), { answer: fullAnswer(existing), score: existing.feedback.overallScore }];
  }
  if (followUp.followUp && assessment.feedback.overallScore < 5) record.followUp = { question: followUp.followUp };
  session.answers[index] = record;
  await store.save(session);
  return { status: "assessed" as const, session };
}

function fullAnswer(record: AnswerRecord) {
  return record.followUp?.reply ? `${record.answer}\n\n${record.followUp.reply}` : record.answer;
}

async function assessAnswerFor(client: OpenRouterClient, session: Session, input: CoachInput) {
  const assessment = await assessAnswer(
    client,
    {
      targetRole: { title: session.targetRole.title, seniority: session.targetRole.seniority },
      questionType: input.questionType,
      question: input.question,
      answer: input.answer,
    },
    { technique: "persona", model: APP_MODEL, reasoningEffort: "minimal" },
  );
  return {
    feedback: assessment.feedback,
    costUsd: assessment.calls.reduce((sum, call) => sum + call.costUsd, 0),
    latencyMs: assessment.calls.reduce((sum, call) => sum + call.latencyMs, 0),
  };
}

export async function answerFollowUp(
  client: OpenRouterClient,
  store: SessionStore,
  id: string,
  body: Record<string, unknown>,
) {
  const session = await loadSession(store, id);
  const { index, question } = findQuestion(session, body);
  const record = session.answers[index];
  if (!record?.followUp) throw new AppError(400, "invalid_input", "This question has no follow-up.");
  if (record.followUp.reply) throw new AppError(409, "already_answered", "The follow-up already has an answer.");
  const reply = rule(checkText(body.answer, "Your answer", LIMITS.followUp, 2));
  countAttempt(session);

  const verdict = await classify(client, "answer", reply, record.followUp.question);
  session.costUsd += verdict.costUsd;
  if (verdict.label === "off_topic") {
    await store.save(session);
    return { status: "declined" as const, message: ANSWER_DECLINED, session };
  }

  const combined = `${record.answer}\n\n(The interviewer asked a follow-up: "${record.followUp.question}")\n\n${reply}`;
  const assessment = await assessAnswerFor(client, session, {
    role: session.targetRole.title,
    questionType: question.type,
    question: question.question,
    answer: combined,
  });
  session.costUsd += assessment.costUsd;
  session.answers[index] = {
    ...record,
    followUp: { ...record.followUp, reply, scoreBefore: record.feedback.overallScore },
    feedback: assessment.feedback,
    injectionIgnored: record.injectionIgnored || verdict.label === "injection",
    costUsd: record.costUsd + assessment.costUsd + verdict.costUsd,
    latencyMs: assessment.latencyMs,
    stronger: undefined,
  };
  await store.save(session);
  return { status: "assessed" as const, session };
}

export async function requestStrongerAnswer(
  client: OpenRouterClient,
  store: SessionStore,
  id: string,
  body: Record<string, unknown>,
) {
  const session = await loadSession(store, id);
  const { index, question } = findQuestion(session, body);
  const record = session.answers[index];
  if (!record) throw new AppError(400, "invalid_input", "Answer the question first.");
  if (record.feedback.overallScore >= 5) throw new AppError(400, "invalid_input", "This answer already scored 5 out of 5.");
  if (record.stronger) return { session };
  ensureBudget(session);
  const stronger = await writeStrongerAnswer(
    client,
    { role: roleOf(session), questionType: question.type, question: question.question, answer: fullAnswer(record) },
    record.feedback,
  );
  session.costUsd += stronger.costUsd;
  record.stronger = stronger;
  record.costUsd += stronger.costUsd;
  await store.save(session);
  return { session };
}
