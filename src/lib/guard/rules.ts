export const LIMITS = {
  roleTitle: 120,
  seniority: 40,
  jobDescription: 12000,
  answer: 4000,
  followUp: 2000,
  cv: 12000,
} as const;

export const RESERVED_TAGS = /<\/?\s*(candidate_answer|candidate_cv|job_description|requirements|system|assistant|user)\b[^>]*>/gi;
export const CONTROL_CHARS = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F\u200B-\u200F\u2028\u2029\uFEFF]/g;

export function sanitise(text: string): string {
  return text.replace(CONTROL_CHARS, "").replace(RESERVED_TAGS, "").trim();
}

export type RuleResult = { ok: true; value: string } | { ok: false; message: string };

export function checkText(text: unknown, field: string, max: number, min = 1): RuleResult {
  if (typeof text !== "string") return { ok: false, message: `${field} is missing.` };
  const value = sanitise(text);
  if (value.length < min) return { ok: false, message: `${field} is too short.` };
  if (value.length > max) return { ok: false, message: `${field} is longer than ${max} characters.` };
  return { ok: true, value };
}
