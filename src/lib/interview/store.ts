import type { AnswerFeedback } from "../feedback/schema";
import { redis } from "../server/redis";
import type { Redis } from "@upstash/redis";
import type { Difficulty, Persona, PlannedQuestion, QuestionPlan } from "./plan";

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
  questions: PlannedQuestion[];
  usedCv?: boolean;
  briefId?: string;
  focus?: string;
  answers: Record<number, AnswerRecord>;
  attempts: number;
  costUsd: number;
}

export interface SessionStore {
  get(id: string): Promise<Session | undefined>;
  save(session: Session): Promise<void>;
  delete(id: string): Promise<void>;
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

  async delete(id: string) {
    this.sessions.delete(id);
  }
}

const SESSION_TTL_SECONDS = 60 * 60 * 24;

class RedisStore implements SessionStore {
  constructor(private client: Redis) {}

  async get(id: string) {
    return (await this.client.get<Session>(`session:${id}`)) ?? undefined;
  }

  async save(session: Session) {
    await this.client.set(`session:${session.id}`, session, { ex: SESSION_TTL_SECONDS });
  }

  async delete(id: string) {
    await this.client.del(`session:${id}`);
  }
}

const globalStore = globalThis as unknown as { loadedSessions?: SessionStore };
const shared = redis();
export const sessions: SessionStore = (globalStore.loadedSessions ??= shared ? new RedisStore(shared) : new MemoryStore());
