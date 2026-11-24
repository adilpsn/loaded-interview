import type { Session } from "@/lib/interview/store";

export type { Session };

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, headers: { "Content-Type": "application/json" } });
  } catch {
    throw new ApiError("network", "Couldn't reach the server. Check your connection and try again.");
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(body?.error ?? "unknown", body?.message ?? "Something went wrong. Please try again.");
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
}

export type AnswerResponse =
  | { status: "assessed"; session: Session }
  | { status: "declined"; message: string; session: Session };

export const api = {
  start: (request: SetupRequest) => call<Session>("/api/sessions", { method: "POST", body: JSON.stringify(request) }),
  get: (id: string) => call<Session>(`/api/sessions/${id}`),
  answer: (id: string, index: number, answer: string) =>
    call<AnswerResponse>(`/api/sessions/${id}/answers`, { method: "POST", body: JSON.stringify({ index, answer }) }),
};

export const usd = (value: number) => `$${value < 0.01 ? value.toFixed(4) : value.toFixed(3)}`;
