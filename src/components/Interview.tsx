"use client";

import { useEffect, useState } from "react";
import { ApiError, api, usd, type Session } from "./api";
import { FollowUp, StrongerAnswer, TryAgain } from "./AnswerExtras";
import { FeedbackCard } from "./FeedbackCard";
import { MicButton, appendText } from "./MicButton";
import { loadInterviewUi, saveInterviewUi } from "./storage";

const ENDED_CODES = new Set(["not_found", "session_cap", "attempt_cap"]);

type Status = "answered" | "skipped" | "open" | "upcoming";

const STATUS_LABEL: Record<Status, string> = {
  answered: "answered",
  skipped: "skipped",
  open: "not answered yet",
  upcoming: "not asked yet",
};

function QuestionRow({ session, index, skills }: { session: Session; index: number; skills: Record<string, string> }) {
  const q = session.questions[index];
  const skill = q.requirementId ? skills[q.requirementId] : undefined;
  return (
    <div style={{ display: "flex", gap: 14, alignItems: "start" }}>
      <span className="avatar" aria-hidden="true">
        {session.persona === "hr" ? "HR" : "T"}
      </span>
      <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
        <span className="label">
          {session.focus && skill ? `Practising ${skill}, question ${index + 1} of ${session.questions.length}` : `Question ${index + 1} of ${session.questions.length}, ${q.type}`}
          {!session.focus && skill && <span className="question-skill"> · tests {skill}</span>}
        </span>
        <h1 className="serif question-title">
          {q.question}
        </h1>
      </div>
    </div>
  );
}

function QuestionNav({
  session,
  statusOf,
  viewing,
  disabled,
  onSelect,
  compact,
}: {
  session: Session;
  statusOf: (i: number) => Status;
  viewing: number;
  disabled: boolean;
  onSelect: (i: number) => void;
  compact?: boolean;
}) {
  return (
    <ol className={compact ? "qnav qnav-compact" : "qnav"}>
      {session.questions.map((q, i) => {
        const status = statusOf(i);
        const record = session.answers[i];
        return (
          <li key={i}>
            <button
              type="button"
              className="qnav-item"
              aria-current={i === viewing ? "step" : undefined}
              aria-label={compact ? `Question ${i + 1}, ${STATUS_LABEL[status]}` : undefined}
              disabled={disabled || status === "upcoming"}
              onClick={() => onSelect(i)}
            >
              <span className={`qnav-dot qnav-${status}`} aria-hidden={compact ? true : undefined}>
                {i + 1}
              </span>
              {!compact && (
                <>
                  <span className="qnav-text">
                    <span className="qnav-title">
                      Question {i + 1}
                      <span className="sr-only">, {STATUS_LABEL[status]}</span>
                    </span>
                    {status !== "upcoming" && <span className="qnav-snippet">{q.question}</span>}
                  </span>
                  {record ? (
                    <span className="mono qnav-meta">
                      {record.feedback.overallScore}
                      <span className="faint">/5</span>
                    </span>
                  ) : status === "skipped" ? (
                    <span className="qnav-meta faint">Skipped</span>
                  ) : null}
                </>
              )}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export function Interview({
  session,
  skills,
  onUpdate,
  onEnd,
  onRestart,
}: {
  session: Session;
  skills: Record<string, string>;
  onUpdate: (session: Session) => void;
  onEnd: () => void;
  onRestart: () => void;
}) {
  const total = session.questions.length;
  const [initial] = useState(() => {
    const stored = loadInterviewUi(session.id);
    const valid = (i: unknown): i is number => Number.isInteger(i) && (i as number) >= 0 && (i as number) < total;
    let firstOpen = total - 1;
    for (let i = 0; i < total; i++)
      if (!session.answers[i]) {
        firstOpen = i;
        break;
      }
    const answered = Object.keys(session.answers).map(Number);
    const reached = Math.min(
      total - 1,
      Math.max(firstOpen, valid(stored.reached) ? stored.reached : 0, ...answered.map((i) => i + 1)),
    );
    const viewing = valid(stored.viewing) && stored.viewing <= reached ? stored.viewing : firstOpen;
    const skipped = Array.isArray(stored.skipped) ? stored.skipped.filter((i) => valid(i) && !session.answers[i]) : [];
    const drafts: Record<number, string> = {};
    for (const [key, value] of Object.entries(stored.drafts ?? {}))
      if (valid(Number(key)) && typeof value === "string") drafts[Number(key)] = value;
    return { viewing, reached, skipped, drafts };
  });
  const [viewing, setViewing] = useState(initial.viewing);
  const [reached, setReached] = useState(initial.reached);
  const [skipped, setSkipped] = useState<number[]>(initial.skipped);
  const [drafts, setDrafts] = useState<Record<number, string>>(initial.drafts);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "notice" | "error"; text: string; ended?: boolean } | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [retrying, setRetrying] = useState<number | null>(null);

  useEffect(() => {
    saveInterviewUi(session.id, { viewing, reached, skipped, drafts });
  }, [session.id, viewing, reached, skipped, drafts]);

  const record = session.answers[viewing];
  const draft = drafts[viewing] ?? "";
  const answeredCount = Object.keys(session.answers).length;

  const statusOf = (i: number): Status =>
    session.answers[i] ? "answered" : skipped.includes(i) ? "skipped" : i <= reached ? "open" : "upcoming";

  const nextAfter = (from: number, skippedNow: number[]) => {
    for (let j = from + 1; j < total; j++) if (!session.answers[j] && !skippedNow.includes(j)) return j;
    return null;
  };
  const next = nextAfter(viewing, skipped);
  const firstSkipped = skipped.filter((i) => !session.answers[i] && i !== viewing).sort((a, b) => a - b)[0];

  const go = (i: number | null) => {
    if (busy) return;
    if (i === null) {
      onEnd();
      return;
    }
    setMessage(null);
    setRetrying(null);
    setViewing(i);
    setReached((r) => Math.max(r, i));
    window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  const skip = () => {
    const skippedNow = skipped.includes(viewing) ? skipped : [...skipped, viewing];
    setSkipped(skippedNow);
    go(nextAfter(viewing, skippedNow));
  };

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || draft.trim().length < 2) return;
    setBusy(true);
    setMessage(null);
    try {
      const result = await api.answer(session.id, viewing, draft, retrying === viewing);
      onUpdate(result.session);
      if (result.status === "declined") setMessage({ kind: "notice", text: result.message });
      else {
        const score = result.session.answers[viewing]?.feedback.overallScore;
        setRetrying(null);
        setSkipped((s) => s.filter((i) => i !== viewing));
        setDrafts((d) => {
          const next = { ...d };
          delete next[viewing];
          return next;
        });
        setAnnouncement(`Question ${viewing + 1} scored ${score} out of 5.`);
        requestAnimationFrame(() => document.getElementById(`fb-${viewing}`)?.focus());
      }
    } catch (error) {
      setMessage(
        error instanceof ApiError
          ? { kind: "error", text: error.message, ended: ENDED_CODES.has(error.code) }
          : { kind: "error", text: "Something went wrong. Your answer is still here, so send it again." },
      );
    } finally {
      setBusy(false);
    }
  };

  const nav = (compact?: boolean) => (
    <QuestionNav
      session={session}
      statusOf={statusOf}
      viewing={viewing}
      disabled={busy}
      onSelect={go}
      compact={compact}
    />
  );

  return (
    <main className="wrap interview-grid">
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      <div className="stage">
        <nav aria-label="Questions" className="qnav-mobile">
          {nav(true)}
        </nav>
        <div key={viewing} className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <QuestionRow session={session} index={viewing} skills={skills} />
          {record && retrying !== viewing ? (
            <>
              <div className="bubble">
                <span className="label" style={{ display: "block", marginBottom: 4 }}>
                  Your answer
                </span>
                {record.answer}
              </div>
              <FeedbackCard record={record} index={viewing} />
              <StrongerAnswer session={session} index={viewing} onUpdate={onUpdate} />
              <div className="indent" style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
                <button className="btn" type="button" onClick={() => go(next)}>
                  {next === null ? "See your scorecard" : next === viewing + 1 ? "Next question" : `Go to question ${next + 1}`}
                </button>
                {next === null && firstSkipped !== undefined && (
                  <button className="btn btn-ghost" type="button" onClick={() => go(firstSkipped)}>
                    Answer skipped question {firstSkipped + 1}
                  </button>
                )}
                <TryAgain
                  session={session}
                  index={viewing}
                  onRetry={() => {
                    setDrafts({ ...drafts, [viewing]: record.answer });
                    setMessage(null);
                    setRetrying(viewing);
                  }}
                />
              </div>
              <FollowUp session={session} index={viewing} onUpdate={onUpdate} />
            </>
          ) : (
            <form
              className="card indent"
              onSubmit={send}
              style={{ padding: 28, display: "flex", flexDirection: "column", gap: 18 }}
              aria-label={`Your answer to question ${viewing + 1}`}
            >
              {retrying === viewing && (
                <p className="faint" style={{ margin: 0, fontSize: 15 }}>
                  Try again: your last answer is in the box to edit. The new score replaces the old one.{" "}
                  <button type="button" className="link-btn" onClick={() => setRetrying(null)} disabled={busy}>
                    Cancel
                  </button>
                </p>
              )}
              {skipped.includes(viewing) && (
                <p className="faint" style={{ margin: 0, fontSize: 15 }}>
                  You skipped this one. Answer it now, or pick another question.
                </p>
              )}
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <label className="label" htmlFor="answer">
                  {session.questions[viewing].type === "behavioural"
                    ? "Your answer: tell it as a story, situation to result"
                    : "Your answer: say it the way you would out loud"}
                </label>
                <textarea
                  id="answer"
                  className="field"
                  rows={7}
                  maxLength={4000}
                  value={draft}
                  onChange={(e) => setDrafts({ ...drafts, [viewing]: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(e);
                  }}
                  readOnly={busy}
                  aria-describedby="answer-hint"
                  placeholder="Write as much or as little as you would say in the room."
                  autoFocus
                />
              </div>
              {message && (
                <div className={message.kind} role="alert" style={{ display: "flex", flexDirection: "column", gap: 10, alignItems: "flex-start" }}>
                  <p style={{ margin: 0 }}>{message.text}</p>
                  {message.ended && (
                    <button type="button" className="btn btn-small" onClick={onRestart}>
                      Start a new interview
                    </button>
                  )}
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
                <span style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", minWidth: 0 }}>
                  {retrying !== viewing && (
                    <button type="button" className="link-btn" onClick={skip} disabled={busy} style={{ paddingLeft: 0 }}>
                      Skip this question
                    </button>
                  )}
                  <MicButton onText={(text) => setDrafts((d) => ({ ...d, [viewing]: appendText(d[viewing] ?? "", text) }))} disabled={busy} />
                </span>
                <span style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end" }}>
                  <span id="answer-hint" className="faint shortcut">
                    {busy ? "About ten seconds" : <><kbd>Ctrl</kbd> or <kbd>⌘</kbd> + <kbd>Enter</kbd> to send</>}
                  </span>
                  <button className="btn" type="submit" disabled={busy || draft.trim().length < 2} aria-busy={busy}>
                    {busy && <span className="spinner" aria-hidden="true" />}
                    {busy ? "Scoring your answer" : "Send answer"}
                  </button>
                </span>
              </div>
            </form>
          )}
        </div>
      </div>

      <aside className="interview-aside" aria-label="Session">
        <div className="card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 4, padding: "4px 10px 0" }}>
            <span className="session-role" title={session.targetRole.title}>
              {session.targetRole.title}
              {session.targetRole.company ? `, ${session.targetRole.company}` : ""}
            </span>
            <span className="faint" style={{ fontSize: 14 }}>
              {session.targetRole.seniority}, {session.persona === "hr" ? "HR" : "technical"} interviewer, {session.difficulty} difficulty
            </span>
            {session.focus && skills[session.focus] && (
              <span className="chip" style={{ alignSelf: "flex-start", marginTop: 6 }}>
                Practice set: {skills[session.focus]}
              </span>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: "0 10px" }}>
            <span style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
              <span className="label">Progress</span>
              <span>
                {answeredCount} of {total} answered
              </span>
            </span>
            <span className="progress">
              <span style={{ width: `${(answeredCount / total) * 100}%` }} />
            </span>
          </div>
          <nav aria-label="Questions" className="qnav-desktop">
            {nav()}
          </nav>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, padding: "0 10px 4px" }}>
            <button className="btn btn-ghost" type="button" onClick={onEnd} disabled={busy}>
              End and see scorecard
            </button>
            <span className="faint mono" style={{ fontSize: 12, textAlign: "center" }}>
              Cost so far {usd(session.costUsd)}
            </span>
          </div>
        </div>
      </aside>
    </main>
  );
}
