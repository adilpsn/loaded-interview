"use client";

import "./extras.css";
import { useState } from "react";
import { ApiError, api, usd, type Session } from "./api";
import { MicButton, appendText } from "./MicButton";

function withPlaceholders(text: string) {
  return text.split(/(\[[^\]]+\])/g).map((part, i) =>
    part.startsWith("[") && part.endsWith("]") ? (
      <mark key={i} className="placeholder">
        {part.slice(1, -1)}
      </mark>
    ) : (
      part
    ),
  );
}

export function StrongerAnswer({ session, index, onUpdate }: { session: Session; index: number; onUpdate: (s: Session) => void }) {
  const record = session.answers[index];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(Boolean(record?.stronger));
  if (!record || record.feedback.overallScore >= 5) return null;
  const stronger = record.stronger;

  const show = async () => {
    setOpen(true);
    if (stronger) return;
    setBusy(true);
    setError(null);
    try {
      onUpdate((await api.stronger(session.id, index)).session);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't write the stronger answer. Try again.");
    } finally {
      setBusy(false);
    }
  };

  if (!open || (!stronger && !busy && !error)) {
    return (
      <div className="indent">
        <button type="button" className="btn btn-ghost" onClick={show}>
          Show a stronger answer
        </button>
      </div>
    );
  }

  return (
    <section className="card indent stronger" aria-labelledby={`stronger-${index}`} aria-busy={busy}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "baseline", flexWrap: "wrap" }}>
        <h2 id={`stronger-${index}`} className="label" style={{ margin: 0 }}>
          A stronger version of your answer
        </h2>
        {stronger && (
          <button type="button" className="link-btn" onClick={() => setOpen(false)}>
            Hide
          </button>
        )}
      </div>
      {busy && (
        <p className="faint" style={{ margin: 0, display: "flex", gap: 10, alignItems: "center" }}>
          <span className="spinner spinner-dark" aria-hidden="true" />
          Rewriting your answer, about five seconds
        </p>
      )}
      {error && (
        <div className="error" role="alert" style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          {error}
          <button type="button" className="btn btn-small" onClick={show}>
            Try again
          </button>
        </div>
      )}
      {stronger && (
        <>
          <p className="stronger-text">{withPlaceholders(stronger.answer)}</p>
          <p className="faint" style={{ margin: 0, fontSize: 14 }}>
            Built from your own story. Highlighted parts are details only you know: fill them in when you say it.
          </p>
          <div>
            <span className="label">What changed</span>
            <ul className="tidy-list">
              {stronger.changes.map((change, i) => (
                <li key={i}>{change}</li>
              ))}
            </ul>
          </div>
          <span className="faint mono" style={{ fontSize: 12 }}>
            {usd(stronger.costUsd)}
          </span>
        </>
      )}
    </section>
  );
}

export function FollowUp({ session, index, onUpdate }: { session: Session; index: number; onUpdate: (s: Session) => void }) {
  const record = session.answers[index];
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "notice" | "error"; text: string } | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const followUp = record?.followUp;
  if (!followUp) return null;

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || draft.trim().length < 2) return;
    setBusy(true);
    setMessage(null);
    try {
      const result = await api.followUp(session.id, index, draft);
      onUpdate(result.session);
      if (result.status === "declined") setMessage({ kind: "notice", text: result.message });
    } catch (e) {
      setMessage({ kind: "error", text: e instanceof ApiError ? e.message : "Something went wrong. Your reply is still here, so send it again." });
    } finally {
      setBusy(false);
    }
  };

  const before = followUp.scoreBefore;
  const after = record.feedback.overallScore;

  return (
    <section className="followup" aria-label="Follow-up question">
      <div style={{ display: "flex", gap: 14, alignItems: "start" }}>
        <span className="avatar" aria-hidden="true">
          {session.persona === "hr" ? "HR" : "T"}
        </span>
        <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
          <span className="label">Follow-up</span>
          <p className="serif followup-q">{followUp.question}</p>
        </div>
      </div>
      {followUp.reply ? (
        <>
          <div className="bubble">
            <span className="label" style={{ display: "block", marginBottom: 4 }}>
              Your reply
            </span>
            {followUp.reply}
          </div>
          {before !== undefined && (
            <p className="indent faint" style={{ margin: 0, fontSize: 15 }}>
              {before === after
                ? `With your reply, the score for this question stayed at ${after} out of 5.`
                : `With your reply, the score for this question went from ${before} to ${after} out of 5.`}{" "}
              The feedback above covers both.
            </p>
          )}
        </>
      ) : dismissed ? (
        <p className="indent faint" style={{ margin: 0, fontSize: 15 }}>
          Follow-up skipped.{" "}
          <button type="button" className="link-btn" onClick={() => setDismissed(false)}>
            Answer it after all
          </button>
        </p>
      ) : (
        <form className="card indent" onSubmit={send} style={{ padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
          <label className="label" htmlFor={`followup-${index}`}>
            Your reply: a sentence or two is enough. Your score is updated with it.
          </label>
          <textarea
            id={`followup-${index}`}
            className="field"
            rows={3}
            maxLength={2000}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(e);
            }}
            readOnly={busy}
          />
          {message && (
            <div className={message.kind} role="alert">
              {message.text}
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            <span style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              <button type="button" className="link-btn" onClick={() => setDismissed(true)} disabled={busy} style={{ paddingLeft: 0 }}>
                Skip the follow-up
              </button>
              <MicButton onText={(text) => setDraft((d) => appendText(d, text))} disabled={busy} />
            </span>
            <button className="btn" type="submit" disabled={busy || draft.trim().length < 2} aria-busy={busy}>
              {busy && <span className="spinner" aria-hidden="true" />}
              {busy ? "Scoring" : "Send reply"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

export function TryAgain({ session, index, onRetry }: { session: Session; index: number; onRetry: () => void }) {
  const record = session.answers[index];
  if (!record) return null;
  const tries = (record.previous?.length ?? 0) + 1;
  const history = [...(record.previous ?? []).map((p) => p.score), record.feedback.overallScore];
  return (
    <span style={{ display: "inline-flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
      {tries < 3 && (
        <button className="btn btn-ghost" type="button" onClick={onRetry}>
          Try this question again
        </button>
      )}
      {history.length > 1 && (
        <span className="faint" style={{ fontSize: 14 }}>
          Your scores: {history.join(" → ")}
        </span>
      )}
    </span>
  );
}
