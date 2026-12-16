import type { Session } from "./api";

export interface InterviewEntry {
  id: string;
  createdAt: number;
  title: string;
  persona: Session["persona"];
  focused: boolean;
  total: number;
  answered: number;
  average: number | null;
}

const KEY = "loaded.interviews.v1";
export const INTERVIEW_TTL_MS = 1000 * 60 * 60 * 24;
const MAX_INTERVIEWS = 30;

function read(): InterviewEntry[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((e) => e && typeof e.id === "string" && typeof e.createdAt === "number") : [];
  } catch {
    return [];
  }
}

function write(entries: InterviewEntry[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries.slice(0, MAX_INTERVIEWS)));
  } catch {}
}

export function entryOf(session: Session): InterviewEntry {
  const scores = Object.values(session.answers).map((a) => a.feedback.overallScore);
  return {
    id: session.id,
    createdAt: session.createdAt,
    title: session.targetRole.title,
    persona: session.persona,
    focused: Boolean(session.focus),
    total: session.questions.length,
    answered: scores.length,
    average: scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : null,
  };
}

export function logInterview(session: Session) {
  const entry = entryOf(session);
  write([entry, ...read().filter((e) => e.id !== entry.id)].sort((a, b) => b.createdAt - a.createdAt));
}

export function listInterviews(now = Date.now()): InterviewEntry[] {
  return read()
    .filter((e) => now - e.createdAt < INTERVIEW_TTL_MS)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function removeInterviews(ids: string[]) {
  write(read().filter((e) => !ids.includes(e.id)));
}

export const snapshotInterviews = (): InterviewEntry[] => read();
export const restoreInterviews = (entries: InterviewEntry[]) => write(entries);
