import type { Brief, Standing } from "@/lib/brief/schema";
import type { Session } from "@/lib/interview/store";

export type { Brief, Session };

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

async function call<T>(url: string, init: RequestInit | undefined, failed: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, headers: { "Content-Type": "application/json" } });
  } catch {
    throw new ApiError("network", "Couldn't reach the server. Check your connection and try again.");
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const code = typeof body?.error === "string" ? body.error : "unknown";
    const known = code !== "unknown" && code !== "internal" && typeof body?.message === "string";
    throw new ApiError(code, known ? body.message : failed);
  }
  return body as T;
}

export interface SetupRequest {
  source: "paste" | "role";
  jobDescription?: string;
  roleTitle?: string;
  seniority?: string;
  persona: "hr" | "technical";
  difficulty: "easy" | "medium" | "hard";
  questionCount: 3 | 5 | 8;
  cv?: string;
}

export interface BriefStartRequest {
  briefToken: string;
  focus?: string;
  ratings: Record<string, Standing>;
  persona: SetupRequest["persona"];
  difficulty: SetupRequest["difficulty"];
  questionCount: SetupRequest["questionCount"];
  cv?: string;
}

export type AnswerResponse =
  | { status: "assessed"; session: Session }
  | { status: "declined"; message: string; session: Session };

export const api = {
  brief: (request: SetupRequest) =>
    call<{ brief: Brief; token: string }>(
      "/api/briefs",
      { method: "POST", body: JSON.stringify(request) },
      "The model didn't respond while reading the role. Your setup is still here, so try again in a moment.",
    ),
  start: (request: SetupRequest | BriefStartRequest) =>
    call<Session>(
      "/api/sessions",
      { method: "POST", body: JSON.stringify(request) },
      "The model didn't respond while planning your questions. Your setup is still here, so try again in a moment.",
    ),
  get: (id: string) => call<Session>(`/api/sessions/${id}`, undefined, "Couldn't load your interview."),
  remove: (id: string) => call<{ deleted: boolean }>(`/api/sessions/${id}`, { method: "DELETE", keepalive: true }, "Couldn't delete your interview."),
  answer: (id: string, index: number, answer: string, retry = false) =>
    call<AnswerResponse>(
      `/api/sessions/${id}/answers`,
      { method: "POST", body: JSON.stringify({ index, answer, retry }) },
      "The model didn't respond while scoring. Your answer is still here, so send it again in a moment.",
    ),
  followUp: (id: string, index: number, answer: string) =>
    call<AnswerResponse>(
      `/api/sessions/${id}/follow-up`,
      { method: "POST", body: JSON.stringify({ index, answer }) },
      "The model didn't respond while scoring. Your reply is still here, so send it again in a moment.",
    ),
  stronger: (id: string, index: number) =>
    call<{ session: Session }>(
      `/api/sessions/${id}/stronger`,
      { method: "POST", body: JSON.stringify({ index }) },
      "The model didn't respond while writing the stronger answer. Try again in a moment.",
    ),
};

export const usd = (value: number) => `$${value < 0.01 ? value.toFixed(4) : value.toFixed(3)}`;
