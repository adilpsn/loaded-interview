const SESSION_KEY = "loaded.session";
const uiKey = (id: string) => `loaded.ui.${id}`;

export interface InterviewUi {
  viewing: number;
  reached: number;
  skipped: number[];
  drafts: Record<number, string>;
}

function read(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function put(key: string, value: string | null) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {}
}

export const storedSessionId = () => read(SESSION_KEY);

export function rememberSession(id: string) {
  put(SESSION_KEY, id);
}

export function releaseSession() {
  put(SESSION_KEY, null);
}

export function dropInterviewUi(id: string) {
  put(uiKey(id), null);
}

export function forgetSession() {
  const id = read(SESSION_KEY);
  if (id) put(uiKey(id), null);
  put(SESSION_KEY, null);
}

export function loadInterviewUi(id: string): Partial<InterviewUi> {
  try {
    const parsed = JSON.parse(read(uiKey(id)) ?? "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveInterviewUi(id: string, ui: InterviewUi) {
  put(uiKey(id), JSON.stringify(ui));
}
