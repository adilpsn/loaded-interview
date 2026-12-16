import { beforeEach, describe, expect, it } from "vitest";
import type { Brief, Requirement } from "@/lib/brief/schema";
import type { Session } from "./api";
import { currentBrief, practiceOf, practiseFirst, recordSession, saveBrief, type SavedBrief } from "./gaps";

const memory = new Map<string, string>();
globalThis.localStorage = {
  getItem: (k: string) => memory.get(k) ?? null,
  setItem: (k: string, v: string) => void memory.set(k, v),
  removeItem: (k: string) => void memory.delete(k),
  clear: () => memory.clear(),
  key: () => null,
  length: 0,
} as Storage;

const req = (id: string, weight: Requirement["weight"], verdict: "shown" | "partial" | "not_shown" | null): Requirement => ({
  id,
  skill: id.toUpperCase(),
  adSays: "",
  howTested: "",
  weight,
  kind: "technical",
  cv: verdict ? { verdict, evidence: verdict === "not_shown" ? [] : ["quote"], note: "" } : null,
});

function saved(requirements: Requirement[], ratings: SavedBrief["ratings"] = {}): SavedBrief {
  const brief: Brief = { id: "b1", createdAt: 1, targetRole: { title: "T", seniority: "mid", company: null }, summary: "", requirements, stages: [], questionsToAsk: [], usedCv: requirements.some((r) => r.cv), costUsd: 0 };
  return { brief, token: "t", choice: { persona: "technical", difficulty: "medium", questionCount: 5 }, ratings, practice: {} };
}

function session(scores: Array<number | null>, ids: string[]): Session {
  const answers: Session["answers"] = {};
  scores.forEach((s, i) => {
    if (s !== null) answers[i] = { answer: "a", feedback: { questionType: "technical", overallScore: s, star: null, rubric: null, strengths: [], improvements: [], summary: "" }, injectionIgnored: false, costUsd: 0, latencyMs: 0 };
  });
  return { id: "s1", createdAt: 1, persona: "technical", difficulty: "medium", targetRole: { title: "T", seniority: "mid", company: null }, questions: ids.map((id) => ({ type: "technical", question: "q", requirementId: id })), answers, attempts: 0, costUsd: 0, briefId: "b1" };
}

beforeEach(() => memory.clear());

describe("practiseFirst", () => {
  it("ranks by weight times gap and skips skills with no standing", () => {
    const s = saved([req("a", "high", "shown"), req("b", "light", "not_shown"), req("c", "high", "partial"), req("d", "high", null)]);
    expect(practiseFirst(s).map((r) => r.id)).toEqual(["c", "b", "a"]);
  });
  it("uses self-ratings when there is no CV", () => {
    const s = saved([req("a", "high", null), req("b", "light", null)], { b: "not_shown" });
    expect(practiseFirst(s).map((r) => r.id)).toEqual(["b"]);
  });
  it("moves a gap down once its latest practice scores 4 or more", () => {
    const s = saved([req("a", "high", "not_shown"), req("b", "medium", "partial")]);
    s.practice = { a: { x: { score: 2, at: 1 }, y: { score: 4, at: 2 } } };
    expect(practiseFirst(s).map((r) => r.id)).toEqual(["b", "a"]);
  });
});

describe("recordSession", () => {
  it("saves each scored answer once against its skill, in order", () => {
    saveBrief(saved([req("a", "high", "not_shown")]));
    recordSession(session([2, null, 3], ["a", "a", "a"]));
    recordSession(session([2, 4, 3], ["a", "a", "a"]));
    expect(practiceOf(currentBrief()!, "a")).toHaveLength(3);
    expect(practiceOf(currentBrief()!, "a").sort()).toEqual([2, 3, 4]);
  });
  it("ignores sessions from another brief", () => {
    saveBrief(saved([req("a", "high", "not_shown")]));
    expect(recordSession({ ...session([2], ["a"]), briefId: "other" })).toBeNull();
  });
});
