import { assessAnswer } from "../feedback/assess";
import { classify } from "../guard/classify";
import { LIMITS, checkText } from "../guard/rules";
import { APP_MODEL } from "../llm/models";
import type { OpenRouterClient } from "../llm/openrouter";
import { AppError } from "../server/errors";
import { Difficulty, Persona, planQuestions } from "./plan";
import type { Session, SessionStore } from "./store";

export const QUESTION_COUNTS = [3, 5, 8] as const;
const SESSION_SPEND_CAP_USD = 0.1;
const ATTEMPTS_PER_QUESTION = 3;

export const SETUP_DECLINED = {
  off_topic: "That doesn't look like a job. Paste a job ad, or type a job title, and I'll plan the interview.",
  injection: "That text tries to give the app instructions, so it wasn't used. Paste the job ad itself, or type a job title.",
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

export async function startSession(client: OpenRouterClient, store: SessionStore, body: Record<string, unknown>) {
  const persona = Persona.safeParse(body.persona);
  const difficulty = Difficulty.safeParse(body.difficulty);
  const questionCount = Number(body.questionCount);
  if (!persona.success || !difficulty.success || !QUESTION_COUNTS.includes(questionCount as 3)) {
    throw new AppError(400, "invalid_input", "Choose an interviewer, a difficulty and a number of questions.");
  }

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

  const verdict = await classify(client, "setup", jobDescription ?? `${roleTitle} ${seniority ?? ""}`.trim());
  if (verdict.label !== "on_topic") {
    throw new AppError(422, verdict.label, SETUP_DECLINED[verdict.label]);
  }

  const { plan, costUsd } = await planQuestions(client, {
    jobDescription,
    roleTitle,
    seniority,
    persona: persona.data,
    difficulty: difficulty.data,
    questionCount,
  });
  const session: Session = {
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    persona: persona.data,
    difficulty: difficulty.data,
    targetRole: plan.targetRole,
    questions: plan.questions,
    answers: {},
    attempts: 0,
    costUsd: verdict.costUsd + costUsd,
  };
  await store.save(session);
  return session;
}

export async function loadSession(store: SessionStore, id: string) {
  const session = await store.get(id);
  if (!session) throw new AppError(404, "not_found", "This session has expired. Start a new one.");
  return session;
}

export async function answerQuestion(
  client: OpenRouterClient,
  store: SessionStore,
  id: string,
  body: Record<string, unknown>,
) {
  const session = await loadSession(store, id);
  const index = Number(body.index);
  const question = session.questions[index];
  if (!Number.isInteger(index) || !question) throw new AppError(400, "invalid_input", "Unknown question.");
  if (session.answers[index]) throw new AppError(409, "already_answered", "This question already has an answer.");
  if (session.attempts >= session.questions.length * ATTEMPTS_PER_QUESTION) {
    throw new AppError(429, "attempt_cap", "Too many attempts in this session. Start a new one.");
  }
  ensureBudget(session);
  const answer = rule(checkText(body.answer, "Your answer", LIMITS.answer, 2));
  session.attempts += 1;

  const verdict = await classify(client, "answer", answer, question.question);
  session.costUsd += verdict.costUsd;
  if (verdict.label === "off_topic") {
    await store.save(session);
    return { status: "declined" as const, message: ANSWER_DECLINED, session };
  }

  const assessment = await assessAnswer(
    client,
    {
      targetRole: { title: session.targetRole.title, seniority: session.targetRole.seniority },
      questionType: question.type,
      question: question.question,
      answer,
    },
    { technique: "persona", model: APP_MODEL, reasoningEffort: "minimal" },
  );
  const costUsd = assessment.calls.reduce((sum, call) => sum + call.costUsd, 0);
  const latencyMs = assessment.calls.reduce((sum, call) => sum + call.latencyMs, 0);
  session.costUsd += costUsd;
  session.answers[index] = {
    answer,
    feedback: assessment.feedback,
    injectionIgnored: verdict.label === "injection",
    costUsd: costUsd + verdict.costUsd,
    latencyMs,
  };
  await store.save(session);
  return { status: "assessed" as const, session };
}
