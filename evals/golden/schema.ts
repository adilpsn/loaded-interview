import { z } from "zod/v4";

const StarLevel = z.enum(["missing", "weak", "strong"]);

export const GoldenItem = z.object({
  id: z.string(),
  targetRole: z.object({
    title: z.string(),
    seniority: z.enum(["junior", "mid", "senior"]),
  }),
  questionType: z.enum(["behavioural", "technical"]),
  question: z.string(),
  answer: z.string(),
  label: z.object({
    overallScore: z.number().int().min(1).max(5),
    star: z
      .object({
        situation: StarLevel,
        task: StarLevel,
        action: StarLevel,
        result: StarLevel,
      })
      .nullable(),
  }),
  rationale: z.string(),
  tags: z.array(z.string()),
});
export type GoldenItem = z.infer<typeof GoldenItem>;

export const GoldenSet = z.array(GoldenItem);
export type GoldenSet = z.infer<typeof GoldenSet>;
