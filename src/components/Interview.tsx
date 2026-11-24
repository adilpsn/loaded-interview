"use client";

import { useEffect, useRef, useState } from "react";
import { ApiError, api, usd, type Session } from "./api";
import { FeedbackCard } from "./FeedbackCard";

function QuestionRow({ session, index }: { session: Session; index: number }) {
  const q = session.questions[index];
  return (
    <div style={{ display: "flex", gap: 14, alignItems: "start" }}>
      <span className="avatar" aria-hidden="true">
        {session.persona === "hr" ? "HR" : "T"}
      </span>
      <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
        <span className="label">
          Question {index + 1} of {session.questions.length}, {q.type}
        </span>
        <p className="serif" style={{ margin: 0, fontSize: 22, lineHeight: 1.35 }}>
          {q.question}
        </p>
      </div>
    </div>
  );
}

export function Interview({
  session,
  onUpdate,
  onEnd,
}: {
  session: Session;
  onUpdate: (session: Session) => void;
  onEnd: () => void;
}) {
  const total = session.questions.length;
  const firstOpen = () => {
    for (let i = 0; i < total; i++) if (!session.answers[i]) return i;
    return total;
  };
  const [active, setActive] = useState(firstOpen);
  const [skipped, setSkipped] = useState<number[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "notice" | "error"; text: string } | null>(null);
  const bottom = useRef<HTMLDivElement>(null);

  const answeredActive = active < total && Boolean(session.answers[active]);
  const answeredCount = Object.keys(session.answers).length;

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [active, answeredActive]);

  const advance = () => {
    setMessage(null);
    setDraft("");
    if (active + 1 >= total) onEnd();
    else setActive(active + 1);
  };

  const skip = () => {
    setSkipped([...skipped, active]);
    advance();
  };

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || draft.trim().length < 2) return;
    setBusy(true);
    setMessage(null);
    try {
      const result = await api.answer(session.id, active, draft);
      onUpdate(result.session);
      if (result.status === "declined") setMessage({ kind: "notice", text: result.message });
    } catch (error) {
      setMessage({ kind: "error", text: error instanceof ApiError ? error.message : "Something went wrong. Please try again." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="wrap" style={{ paddingBlock: "48px 96px", display: "flex", flexWrap: "wrap", gap: 40, alignItems: "start" }}>
      <div style={{ flex: "999 1 560px", minWidth: 0, display: "flex", flexDirection: "column", gap: 28 }}>
        {session.questions.slice(0, Math.min(active + 1, total)).map((_, i) => {
          const record = session.answers[i];
          const isActive = i === active;
          return (
            <div key={i} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <QuestionRow session={session} index={i} />
              {record && (
                <>
                  <div className="bubble">
                    <span className="label" style={{ display: "block", marginBottom: 4 }}>
                      Your answer
                    </span>
                    {record.answer}
                  </div>
                  <FeedbackCard record={record} index={i} />
                </>
              )}
              {!record && skipped.includes(i) && (
                <span className="indent faint" style={{ fontSize: 14 }}>
                  Skipped
                </span>
              )}
              {isActive && !record && (
                <form
                  className="card indent"
                  onSubmit={send}
                  style={{ padding: 28, display: "flex", flexDirection: "column", gap: 18 }}
                  aria-label={`Your answer to question ${i + 1}`}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <label className="label" htmlFor="answer">
                      {session.questions[i].type === "behavioural"
                        ? "Your answer: tell it as a story, situation to result"
                        : "Your answer: say it the way you would out loud"}
                    </label>
                    <textarea
                      id="answer"
                      className="field"
                      rows={6}
                      maxLength={4000}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(e);
                      }}
                      placeholder="Write as much or as little as you would say in the room."
                      autoFocus
                    />
                  </div>
                  {message && (
                    <p className={message.kind} role="alert" style={{ margin: 0 }}>
                      {message.text}
                    </p>
                  )}
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
                    <button type="button" className="link-btn" onClick={skip} disabled={busy} style={{ paddingLeft: 0 }}>
                      Skip this question
                    </button>
                    <button className="btn" type="submit" disabled={busy || draft.trim().length < 2} aria-busy={busy}>
                      {busy && <span className="spinner" aria-hidden="true" />}
                      {busy ? "Scoring your answer" : "Send answer"}
                    </button>
                  </div>
                </form>
              )}
              {isActive && record && (
                <div className="indent">
                  <button className="btn" type="button" onClick={advance}>
                    {i + 1 >= total ? "See your scorecard" : "Next question"}
                  </button>
                </div>
              )}
            </div>
          );
        })}
        <div ref={bottom} />
      </div>

      <aside style={{ flex: "1 1 280px", minWidth: 0, position: "sticky", top: 24 }} aria-label="Session">
        <div className="card" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span style={{ display: "flex", justifyContent: "space-between" }}>
              <span className="label">Progress</span>
              <span className="mono" style={{ fontSize: 14 }}>
                {answeredCount} of {total} answered
              </span>
            </span>
            <span className="progress">
              <span style={{ width: `${(Math.min(active, total) / total) * 100}%` }} />
            </span>
          </div>
          <dl style={{ margin: 0, display: "grid", gridTemplateColumns: "auto 1fr", gap: "10px 16px", fontSize: 15 }}>
            <dt className="faint">Interviewer</dt>
            <dd style={{ margin: 0 }}>{session.persona === "hr" ? "HR" : "Technical"}</dd>
            <dt className="faint">Difficulty</dt>
            <dd style={{ margin: 0, textTransform: "capitalize" }}>{session.difficulty}</dd>
            <dt className="faint">Role</dt>
            <dd style={{ margin: 0, minWidth: 0, overflowWrap: "anywhere" }}>
              {session.targetRole.title}
              {session.targetRole.company ? `, ${session.targetRole.company}` : ""}
              <span className="faint">, {session.targetRole.seniority}</span>
            </dd>
            <dt className="faint">Cost so far</dt>
            <dd className="mono" style={{ margin: 0 }}>
              {usd(session.costUsd)}
            </dd>
          </dl>
          <button className="btn btn-ghost" type="button" onClick={onEnd}>
            End and see scorecard
          </button>
        </div>
      </aside>
    </main>
  );
}
