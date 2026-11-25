import type { AnswerFeedback } from "../feedback/schema";
import type { Difficulty, Persona, QuestionPlan } from "./plan";

export interface AnswerRecord {
  answer: string;
  feedback: AnswerFeedback;
  injectionIgnored: boolean;
  costUsd: number;
  latencyMs: number;
  previous?: Array<{ answer: string; score: number }>;
  followUp?: { question: string; reply?: string; scoreBefore?: number };
  stronger?: { answer: string; changes: string[]; costUsd: number };
}

export interface Session {
  id: string;
  createdAt: number;
  persona: Persona;
  difficulty: Difficulty;
  targetRole: QuestionPlan["targetRole"];
  questions: QuestionPlan["questions"];
  usedCv?: boolean;
  answers: Record<number, AnswerRecord>;
  attempts: number;
  costUsd: number;
}

export interface SessionStore {
  get(id: string): Promise<Session | undefined>;
  save(session: Session): Promise<void>;
}

const MAX_SESSIONS = 500;

class MemoryStore implements SessionStore {
  private sessions = new Map<string, Session>();

  async get(id: string) {
    return this.sessions.get(id);
  }

  async save(session: Session) {
    this.sessions.delete(session.id);
    this.sessions.set(session.id, session);
    while (this.sessions.size > MAX_SESSIONS) {
      const oldest = this.sessions.keys().next().value;
      if (oldest === undefined) break;
      this.sessions.delete(oldest);
    }
  }
}

const globalStore = globalThis as unknown as { loadedSessions?: SessionStore };
export const sessions: SessionStore = (globalStore.loadedSessions ??= new MemoryStore());
