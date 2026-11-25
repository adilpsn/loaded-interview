"use client";

import { useState } from "react";
import type { AnswerRecord } from "@/lib/interview/store";
import { usd } from "./api";

const STAR_PARTS = [
  ["situation", "S", "Situation"],
  ["task", "T", "Task"],
  ["action", "A", "Action"],
  ["result", "R", "Result"],
] as const;

const CRITERIA: Record<string, string> = {
  correctness: "Correctness",
  depth: "Depth",
  clarity: "Clarity",
  role_relevance: "Role fit",
};

function StarHelp() {
  const [open, setOpen] = useState(false);
  return (
    <span className="tip-anchor">
      <button
        type="button"
        className="tip-btn"
        aria-label="How STAR scoring works"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
      >
        ?
      </button>
      {open && (
        <span role="tooltip" className="tip">
          <span style={{ fontWeight: 600 }}>STAR: how a story answer is scored</span>
          <span>
            <b>S</b>ituation: the context, briefly.
            <br />
            <b>T</b>ask: what you were responsible for.
            <br />
            <b>A</b>ction: what you did, in the first person.
            <br />
            <b>R</b>esult: what changed, with a number if you have one.
          </span>
          <span style={{ color: "#cfcfcf" }}>
            Each part is rated missing, weak or strong. Interviewers use it because it separates what you did from what the
            team did.
          </span>
        </span>
      )}
    </span>
  );
}

function RubricHelp() {
  const [open, setOpen] = useState(false);
  return (
    <span className="tip-anchor">
      <button
        type="button"
        className="tip-btn"
        aria-label="How technical answers are scored"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
      >
        ?
      </button>
      {open && (
        <span role="tooltip" className="tip">
          <span style={{ fontWeight: 600 }}>How a technical answer is scored</span>
          <span>
            <b>Correctness</b>: the technical statements are accurate.
            <br />
            <b>Depth</b>: mechanisms, trade-offs and edge cases, not just definitions.
            <br />
            <b>Clarity</b>: structured and easy to follow.
            <br />
            <b>Role fit</b>: tied to this role and its seniority.
          </span>
          <span style={{ color: "#cfcfcf" }}>Each is scored 1 to 5, judged for the seniority of the role.</span>
        </span>
      )}
    </span>
  );
}

export function FeedbackCard({ record, index }: { record: AnswerRecord; index: number }) {
  const { feedback } = record;
  const headingId = `fb-${index}`;
  return (
    <section
      className="card indent fade-in feedback-card"
      style={{ padding: 28, display: "flex", flexDirection: "column", gap: 22 }}
      aria-labelledby={headingId}
    >
      {record.injectionIgnored && (
        <p className="notice" style={{ margin: 0 }}>
          Your answer included instructions to the grader. They were ignored and the answer was scored on its merits.
        </p>
      )}
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
          <span className="feedback-heading">
            <h2 id={headingId} className="serif feedback-title" tabIndex={-1}>
              Feedback on your answer
            </h2>
            {feedback.star ? <StarHelp /> : <RubricHelp />}
          </span>
          <span className="mono feedback-score" aria-label={`Score ${feedback.overallScore} out of 5`}>
            {feedback.overallScore}
            <span className="faint feedback-score-of"> / 5</span>
          </span>
        </div>
        <span className="muted" style={{ maxWidth: "62ch" }}>{feedback.summary}</span>
      </div>

      {feedback.star && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: 12 }}>
          {STAR_PARTS.map(([key, letter, name]) => {
            const part = feedback.star![key];
            return (
              <div key={key} className="star-cell">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <span style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                    <span className="serif" style={{ fontSize: 24, lineHeight: 1 }} aria-hidden="true">
                      {letter}
                    </span>
                    <span className="muted" style={{ fontSize: 14 }}>
                      {name}
                    </span>
                  </span>
                  <span className={`level level-${part.level}`}>{part.level[0].toUpperCase() + part.level.slice(1)}</span>
                </div>
                <span style={{ fontSize: 14, color: "var(--ink-2)" }}>{part.note}</span>
              </div>
            );
          })}
        </div>
      )}

      {feedback.rubric && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: 12 }}>
          {feedback.rubric.map((item) => (
            <div key={item.criterion} className="star-cell">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                <span className="muted" style={{ fontSize: 14 }}>
                  {CRITERIA[item.criterion] ?? item.criterion}
                </span>
                <span className="mono" style={{ fontSize: 18, fontWeight: 500 }}>
                  {item.score}
                  <span className="faint" style={{ fontSize: 13 }}> / 5</span>
                </span>
              </div>
              <span style={{ fontSize: 14, color: "var(--ink-2)" }}>{item.note}</span>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 24 }}>
        <div>
          <span className="label">What worked</span>
          <ul style={{ margin: "8px 0 0", paddingLeft: 20, display: "flex", flexDirection: "column", gap: 6 }}>
            {feedback.strengths.length ? feedback.strengths.map((s) => <li key={s}>{s}</li>) : <li>Nothing to build on yet.</li>}
          </ul>
        </div>
        <div>
          <span className="label">Do next time</span>
          <ul style={{ margin: "8px 0 0", paddingLeft: 20, display: "flex", flexDirection: "column", gap: 6 }}>
            {feedback.improvements.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      </div>
      <span className="faint mono" style={{ fontSize: 13 }}>
        This feedback cost {usd(record.costUsd)} and took {(record.latencyMs / 1000).toFixed(1)} s
      </span>
    </section>
  );
}
