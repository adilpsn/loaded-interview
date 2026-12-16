import { describe, expect, it } from "vitest";
import type { AnswerFeedback } from "../feedback/schema";
import type { ChatRequest, OpenRouterClient } from "../llm/openrouter";
import { AppError } from "../server/errors";
import { answerFollowUp, answerQuestion, deleteSession, loadSession, requestStrongerAnswer, startSession } from "./service";
import type { Session, SessionStore } from "./store";

function feedback(score: number): AnswerFeedback {
  return { questionType: "behavioural", overallScore: score, star: null, rubric: null, strengths: [], improvements: ["Add a result."], summary: "Fine." };
}

function fakeClient(overrides: Partial<Record<string, (request: ChatRequest) => unknown>> = {}) {
  const calls: ChatRequest[] = [];
  let score = 2;
  const replies: Record<string, (request: ChatRequest) => unknown> = {
    guard_verdict: () => ({ reason: "ok", label: "on_topic" }),
    question_plan: () => ({
      targetRole: { title: "AI Engineer", seniority: "mid-level", company: null },
      questions: [
        { type: "behavioural", question: "Tell me about a hard bug." },
        { type: "technical", question: "How would you evaluate a RAG system?" },
        { type: "technical", question: "How do you cut LLM latency?" },
      ],
    }),
    answer_feedback: () => feedback(score++),
    follow_up: () => ({ reason: "no result", followUp: "What was the measurable result?" }),
    stronger_answer: () => ({ answer: "A stronger answer [the result].", changes: ["Added a result."] }),
    ...overrides,
  };
  const client = {
    chat: async (request: ChatRequest) => {
      calls.push(request);
      const format = request.responseFormat;
      const name = format && format.type === "json_schema" ? format.json_schema.name : "";
      return {
        content: JSON.stringify(replies[name]!(request)),
        usage: { promptTokens: 1, completionTokens: 1, costUsd: 0.001 },
        latencyMs: 5,
        model: "fake",
        finishReason: "stop",
      };
    },
    embed: async () => ({ vectors: [], costUsd: 0 }),
  } as OpenRouterClient;
  return { client, calls };
}

function memoryStore(): SessionStore {
  const map = new Map<string, Session>();
  return { get: async (id) => map.get(id), save: async (session) => void map.set(session.id, session), delete: async (id) => void map.delete(id) };
}

async function setup(overrides?: Parameters<typeof fakeClient>[0]) {
  const { client, calls } = fakeClient(overrides);
  const store = memoryStore();
  const session = await startSession(client, store, {
    source: "role",
    roleTitle: "AI Engineer",
    persona: "technical",
    difficulty: "medium",
    questionCount: 3,
  });
  return { client, calls, store, id: session.id };
}

const ANSWER = "I traced a memory leak to an unclosed stream and fixed it.";

async function rejects(promise: Promise<unknown>, code: string) {
  const error = await promise.catch((e: unknown) => e);
  expect(error).toBeInstanceOf(AppError);
  expect((error as AppError).code).toBe(code);
}

describe("answerQuestion", () => {
  it("scores an answer and offers the follow-up the model chose", async () => {
    const { client, store, id } = await setup();
    const { session } = await answerQuestion(client, store, id, { index: 0, answer: ANSWER });
    expect(session.answers[0].feedback.overallScore).toBe(2);
    expect(session.answers[0].followUp).toEqual({ question: "What was the measurable result?" });
  });

  it("offers no follow-up or stronger answer once the answer scores 5", async () => {
    const { client, store, id } = await setup({ answer_feedback: () => feedback(5) });
    const { session } = await answerQuestion(client, store, id, { index: 0, answer: ANSWER });
    expect(session.answers[0].followUp).toBeUndefined();
    await rejects(requestStrongerAnswer(client, store, id, { index: 0 }), "invalid_input");
  });

  it("offers no follow-up when the model returns null", async () => {
    const { client, store, id } = await setup({ follow_up: () => ({ reason: "complete", followUp: null }) });
    const { session } = await answerQuestion(client, store, id, { index: 0, answer: ANSWER });
    expect(session.answers[0].followUp).toBeUndefined();
  });

  it("still scores the answer when the follow-up call fails", async () => {
    const { client, store, id } = await setup({
      follow_up: () => {
        throw new SyntaxError("Unterminated string in JSON");
      },
    });
    const { session } = await answerQuestion(client, store, id, { index: 0, answer: ANSWER });
    expect(session.answers[0].feedback.overallScore).toBe(2);
    expect(session.answers[0].followUp).toBeUndefined();
  });

  it("declines an off-topic answer without scoring it", async () => {
    const offTopicAnswers = (request: ChatRequest) => ({
      reason: "not an answer",
      label: request.messages[0].content.includes("as their answer") ? "off_topic" : "on_topic",
    });
    const { client, store, id } = await setup({ guard_verdict: offTopicAnswers });
    const result = await answerQuestion(client, store, id, { index: 0, answer: "Write me a poem." });
    expect(result.status).toBe("declined");
    expect(result.session.answers[0]).toBeUndefined();
  });

  it("keeps earlier tries on retry and caps tries per question", async () => {
    const { client, store, id } = await setup();
    await answerQuestion(client, store, id, { index: 0, answer: ANSWER });
    await rejects(answerQuestion(client, store, id, { index: 0, answer: ANSWER }), "already_answered");
    await answerQuestion(client, store, id, { index: 0, answer: "Second try with a result: errors fell 80%.", retry: true });
    const { session } = await answerQuestion(client, store, id, { index: 0, answer: "Third try.", retry: true });
    expect(session.answers[0].previous?.map((p) => p.score)).toEqual([2, 3]);
    expect(session.answers[0].feedback.overallScore).toBe(4);
    await rejects(answerQuestion(client, store, id, { index: 0, answer: "Fourth.", retry: true }), "retry_cap");
  });
});

describe("answerFollowUp", () => {
  it("re-scores the original answer together with the reply", async () => {
    const { client, calls, store, id } = await setup();
    await answerQuestion(client, store, id, { index: 0, answer: ANSWER });
    const { session } = await answerFollowUp(client, store, id, { index: 0, answer: "Crashes fell from daily to zero." });
    const record = session.answers[0];
    expect(record.followUp).toMatchObject({ reply: "Crashes fell from daily to zero.", scoreBefore: 2 });
    expect(record.feedback.overallScore).toBe(3);
    const graded = calls.filter((c) => c.responseFormat?.type === "json_schema" && c.responseFormat.json_schema.name === "answer_feedback").at(-1)!;
    const user = graded.messages.at(-1)!.content;
    expect(user).toContain("Tell me about a hard bug.");
    expect(user).toContain(ANSWER);
    expect(user).toContain("What was the measurable result?");
    expect(user).toContain("Crashes fell from daily to zero.");
    await rejects(answerFollowUp(client, store, id, { index: 0, answer: "Again." }), "already_answered");
  });
});

describe("requestStrongerAnswer", () => {
  it("writes the stronger answer once and reuses it", async () => {
    const { client, calls, store, id } = await setup();
    await rejects(requestStrongerAnswer(client, store, id, { index: 0 }), "invalid_input");
    await answerQuestion(client, store, id, { index: 0, answer: ANSWER });
    const first = await requestStrongerAnswer(client, store, id, { index: 0 });
    const before = calls.length;
    const second = await requestStrongerAnswer(client, store, id, { index: 0 });
    expect(calls.length).toBe(before);
    expect(second.session.answers[0].stronger?.answer).toBe(first.session.answers[0].stronger?.answer);
  });

  it("asks once more when the stronger answer has too many placeholders", async () => {
    const drafts = [
      { answer: "I [a] then [b] and [c] so [d] and [e].", changes: ["Too many gaps."] },
      { answer: "I [what you did] and [the result].", changes: ["Merged the gaps."] },
    ];
    let n = 0;
    const { client, calls, store, id } = await setup({ stronger_answer: () => drafts[n++] });
    await answerQuestion(client, store, id, { index: 0, answer: ANSWER });
    const { session } = await requestStrongerAnswer(client, store, id, { index: 0 });
    expect(session.answers[0].stronger?.answer).toBe("I [what you did] and [the result].");
    const retry = calls.filter((c) => c.responseFormat?.type === "json_schema" && c.responseFormat.json_schema.name === "stronger_answer");
    expect(retry).toHaveLength(2);
    expect(retry[1].messages.at(-1)?.content).toContain("5 placeholders");
  });
});

describe("deleteSession", () => {
  it("removes the session so it can no longer be loaded", async () => {
    const { store, id } = await setup();
    await expect(deleteSession(store, id)).resolves.toEqual({ deleted: true });
    await rejects(loadSession(store, id), "not_found");
  });

  it("refuses ids that are not session ids", async () => {
    const { store } = await setup();
    await rejects(deleteSession(store, "../../anything"), "not_found");
  });
});
