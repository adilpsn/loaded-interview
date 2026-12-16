import { z } from "zod/v4";

export const Weight = z.enum(["high", "medium", "light"]);
export type Weight = z.infer<typeof Weight>;

export const Standing = z.enum(["shown", "partial", "not_shown"]);
export type Standing = z.infer<typeof Standing>;

export const SkillKind = z.enum(["technical", "behavioural"]);
export type SkillKind = z.infer<typeof SkillKind>;

const TargetRole = z.object({ title: z.string(), seniority: z.string(), company: z.string().nullable() });

const RoleRequirement = z.object({
  skill: z.string(),
  adSays: z.string(),
  howTested: z.string(),
  weight: Weight,
  kind: SkillKind,
});

const CvJudgement = z.object({ verdict: Standing, evidence: z.array(z.string()), note: z.string() });
export type CvJudgement = z.infer<typeof CvJudgement>;

const roleShape = {
  targetRole: TargetRole,
  summary: z.string(),
  stages: z.array(z.object({ name: z.string(), focus: z.string() })),
  questionsToAsk: z.array(z.string()),
};

export const RoleBriefOutput = z.object({ ...roleShape, requirements: z.array(RoleRequirement) });
export type RoleBriefOutput = z.infer<typeof RoleBriefOutput>;

export const RoleBriefWithCvOutput = z.object({
  ...roleShape,
  requirements: z.array(RoleRequirement.extend({ cv: CvJudgement })),
});

export const CvMatchOutput = z.object({
  matches: z.array(CvJudgement.extend({ requirement: z.number().int() })),
});

export interface Requirement extends z.infer<typeof RoleRequirement> {
  id: string;
  cv: CvJudgement | null;
}

export interface Brief {
  id: string;
  createdAt: number;
  targetRole: z.infer<typeof TargetRole>;
  summary: string;
  requirements: Requirement[];
  stages: RoleBriefOutput["stages"];
  questionsToAsk: string[];
  usedCv: boolean;
  costUsd: number;
}

export interface SealedRequirement extends z.infer<typeof RoleRequirement> {
  id: string;
  verdict: Standing | null;
}

export interface SealedBrief {
  v: 1;
  id: string;
  createdAt: number;
  job: string;
  targetRole: Brief["targetRole"];
  requirements: SealedRequirement[];
}

export const toJsonSchema = (schema: z.ZodType) => z.toJSONSchema(schema, { target: "draft-7" }) as Record<string, unknown>;
