import { describe, expect, it } from "vitest";
import type { SavedBrief } from "./gaps";
import { briefFile, briefFileName, readBriefFile } from "./transfer";

const saved: SavedBrief = {
  brief: {
    id: "b1",
    createdAt: new Date(2026, 11, 3).getTime(),
    targetRole: { title: "Senior ML Engineer / Platform", seniority: "senior", company: null },
    summary: "Owns the eval pipeline.",
    requirements: [
      { id: "r1", skill: "Evals", adSays: "Build evals", howTested: "Design one", weight: "high", kind: "technical", cv: null },
      {
        id: "r2",
        skill: "Mentoring",
        adSays: "Mentor two engineers",
        howTested: "Tell me about",
        weight: "medium",
        kind: "behavioural",
        cv: { verdict: "partial", evidence: ["Mentored an intern"], note: "One example." },
      },
    ],
    stages: [{ name: "Screen", focus: "Fit" }],
    questionsToAsk: ["How is success measured?"],
    usedCv: true,
    costUsd: 0.002,
  },
  token: "payload.signature",
  choice: { persona: "technical", difficulty: "medium", questionCount: 5 },
  ratings: { r1: "not_shown" },
  practice: { r1: { "s:0": { score: 3, at: 1 } } },
};

describe("brief files", () => {
  it("round-trips a saved brief with ratings and practice", () => {
    expect(readBriefFile(briefFile(saved))).toEqual(saved);
  });

  it("rejects files that are not loaded briefs", () => {
    expect(readBriefFile("not json")).toBeNull();
    expect(readBriefFile(JSON.stringify({ kind: "other", v: 1, saved }))).toBeNull();
    expect(readBriefFile(JSON.stringify({ kind: "loaded.prep-brief", v: 1, saved: { ...saved, token: "" } }))).toBeNull();
    const broken = { ...saved, brief: { ...saved.brief, requirements: [{ ...saved.brief.requirements[0], weight: "huge" }] } };
    expect(readBriefFile(JSON.stringify({ kind: "loaded.prep-brief", v: 1, saved: broken }))).toBeNull();
  });

  it("names the file after the role and the day it was built", () => {
    expect(briefFileName(saved)).toBe("loaded-brief-senior-ml-engineer-platform-2026-12-03.json");
  });
});
