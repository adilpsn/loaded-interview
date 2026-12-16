import { z } from "zod/v4";
import { SkillKind, Standing, Weight } from "../lib/brief/schema";
import type { SavedBrief } from "./gaps";

const KIND = "loaded.prep-brief";
const text = z.string().max(4000);

const SavedBriefFile = z.object({
  brief: z.object({
    id: z.string().min(1).max(100),
    createdAt: z.number(),
    targetRole: z.object({ title: text, seniority: text, company: text.nullable() }),
    summary: text,
    requirements: z
      .array(
        z.object({
          id: z.string().min(1).max(100),
          skill: text,
          adSays: text,
          howTested: text,
          weight: Weight,
          kind: SkillKind,
          cv: z.object({ verdict: Standing, evidence: z.array(text).max(10), note: text }).nullable(),
        }),
      )
      .min(1)
      .max(40),
    stages: z.array(z.object({ name: text, focus: text })).max(20),
    questionsToAsk: z.array(text).max(20),
    usedCv: z.boolean(),
    costUsd: z.number(),
  }),
  token: z.string().min(1).max(64_000),
  choice: z.object({
    persona: z.enum(["hr", "technical"]),
    difficulty: z.enum(["easy", "medium", "hard"]),
    questionCount: z.union([z.literal(3), z.literal(5), z.literal(8)]),
  }),
  ratings: z.record(z.string(), Standing),
  practice: z.record(z.string(), z.record(z.string(), z.object({ score: z.number(), at: z.number() }))),
});

const BriefFile = z.object({ kind: z.literal(KIND), v: z.literal(1), saved: SavedBriefFile });

export function briefFile(saved: SavedBrief): string {
  return JSON.stringify({ kind: KIND, v: 1, exportedAt: new Date().toISOString(), saved }, null, 2);
}

export function briefFileName(saved: SavedBrief): string {
  const slug = saved.brief.targetRole.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "role";
  const date = new Date(saved.brief.createdAt);
  const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  return `loaded-brief-${slug}-${day}.json`;
}

export function downloadBrief(saved: SavedBrief) {
  const url = URL.createObjectURL(new Blob([briefFile(saved)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = briefFileName(saved);
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function readBriefFile(content: string): SavedBrief | null {
  try {
    const parsed = BriefFile.safeParse(JSON.parse(content));
    return parsed.success ? (parsed.data.saved as SavedBrief) : null;
  } catch {
    return null;
  }
}
