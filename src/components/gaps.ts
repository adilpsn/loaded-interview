import type { Brief, Requirement, Standing } from "@/lib/brief/schema";
import type { Session, SetupRequest } from "./api";

export type SetupChoice = Pick<SetupRequest, "persona" | "difficulty" | "questionCount">;

export interface PracticeEntry {
  score: number;
  at: number;
}

export interface SavedBrief {
  brief: Brief;
  token: string;
  choice: SetupChoice;
  ratings: Record<string, Standing>;
  practice: Record<string, Record<string, PracticeEntry>>;
}

interface Store {
  current: string | null;
  briefs: Record<string, SavedBrief>;
}

const KEY = "loaded.gaps.v1";
const MAX_BRIEFS = 8;

function read(): Store {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (parsed && typeof parsed === "object" && parsed.briefs && typeof parsed.briefs === "object") return parsed;
  } catch {}
  return { current: null, briefs: {} };
}

function write(store: Store) {
  const ids = Object.keys(store.briefs).sort((a, b) => store.briefs[b].brief.createdAt - store.briefs[a].brief.createdAt);
  for (const id of ids.slice(MAX_BRIEFS)) if (id !== store.current) delete store.briefs[id];
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {}
}

export function currentBrief(): SavedBrief | null {
  const store = read();
  return (store.current && store.briefs[store.current]) || null;
}

export function saveBrief(saved: SavedBrief) {
  const store = read();
  store.briefs[saved.brief.id] = saved;
  store.current = saved.brief.id;
  write(store);
}

export function listBriefs(): SavedBrief[] {
  return Object.values(read().briefs).sort((a, b) => b.brief.createdAt - a.brief.createdAt);
}

export function openBrief(id: string): SavedBrief | null {
  const store = read();
  if (!store.briefs[id]) return null;
  store.current = id;
  write(store);
  return store.briefs[id];
}

export function removeBriefs(ids: string[]) {
  const store = read();
  for (const id of ids) delete store.briefs[id];
  if (store.current && !store.briefs[store.current]) {
    const newest = Object.values(store.briefs).sort((a, b) => b.brief.createdAt - a.brief.createdAt)[0];
    store.current = newest?.brief.id ?? null;
  }
  write(store);
}

export const snapshotBriefs = (): Store => read();
export const restoreBriefs = (store: Store) => write(store);

export function updateBrief(id: string, change: (saved: SavedBrief) => SavedBrief): SavedBrief | null {
  const store = read();
  const saved = store.briefs[id];
  if (!saved) return null;
  store.briefs[id] = change(saved);
  write(store);
  return store.briefs[id];
}

export function recordSession(session: Session): SavedBrief | null {
  if (!session.briefId) return null;
  return updateBrief(session.briefId, (saved) => {
    const practice = { ...saved.practice };
    session.questions.forEach((q, i) => {
      const record = session.answers[i];
      if (!q.requirementId || !record) return;
      const key = `${session.id}:${i}`;
      const entries = { ...(practice[q.requirementId] ?? {}) };
      entries[key] = { score: record.feedback.overallScore, at: entries[key]?.at ?? Date.now() };
      practice[q.requirementId] = entries;
    });
    return { ...saved, practice };
  });
}

export type StandingSource = "cv" | "you";

export function standingOf(saved: SavedBrief, requirement: Requirement): { standing: Standing | null; source: StandingSource | null } {
  if (requirement.cv) return { standing: requirement.cv.verdict, source: "cv" };
  const rating = saved.ratings[requirement.id];
  return rating ? { standing: rating, source: "you" } : { standing: null, source: null };
}

export function practiceOf(saved: SavedBrief, id: string): number[] {
  return Object.values(saved.practice[id] ?? {})
    .sort((a, b) => a.at - b.at)
    .map((e) => e.score);
}

const WEIGHT = { high: 3, medium: 2, light: 1 } as const;
const GAP: Record<Standing, number> = { not_shown: 3, partial: 2, shown: 0.5 };

export function practiseFirst(saved: SavedBrief, limit = 3): Requirement[] {
  return saved.brief.requirements
    .map((r, order) => {
      const { standing } = standingOf(saved, r);
      if (!standing) return null;
      const scores = practiceOf(saved, r.id);
      const gap = scores.length && scores[scores.length - 1] >= 4 ? Math.min(GAP[standing], 0.5) : GAP[standing];
      return { r, order, rank: WEIGHT[r.weight] * gap };
    })
    .filter((x) => x !== null)
    .sort((a, b) => b.rank - a.rank || a.order - b.order)
    .slice(0, limit)
    .map((x) => x.r);
}
