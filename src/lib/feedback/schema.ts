import { z } from "zod/v4";

export const QuestionType = z.enum(["behavioural", "technical"]);
export type QuestionType = z.infer<typeof QuestionType>;

export const StarLevel = z.enum(["missing", "weak", "strong"]);
export type StarLevel = z.infer<typeof StarLevel>;

const StarElement = z.object({ level: StarLevel, note: z.string() });

export const StarAssessment = z.object({
  situation: StarElement,
  task: StarElement,
  action: StarElement,
  result: StarElement,
});

export const RubricCriterion = z.enum(["correctness", "depth", "clarity", "role_relevance"]);

export const RubricAssessment = z.array(
  z.object({
    criterion: RubricCriterion,
    score: z.number().int().min(1).max(5),
    note: z.string(),
  }),
);

const feedbackShape = {
  questionType: QuestionType,
  overallScore: z.number().int().min(1).max(5),
  star: StarAssessment.nullable(),
  rubric: RubricAssessment.nullable(),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  summary: z.string(),
};

export const AnswerFeedback = z.object(feedbackShape);
export type AnswerFeedback = z.infer<typeof AnswerFeedback>;

export const AnswerFeedbackWithAnalysis = z.object({ analysis: z.string(), ...feedbackShape });

export function feedbackJsonSchema(withAnalysis: boolean): Record<string, unknown> {
  return z.toJSONSchema(withAnalysis ? AnswerFeedbackWithAnalysis : AnswerFeedback, {
    target: "draft-7",
  }) as Record<string, unknown>;
}
