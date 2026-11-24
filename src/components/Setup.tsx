"use client";

import { useState } from "react";
import type { SetupRequest } from "./api";
import { TypedRole } from "./TypedRole";

type Source = SetupRequest["source"];
type Difficulty = SetupRequest["difficulty"];
type Persona = SetupRequest["persona"];
type Count = SetupRequest["questionCount"];

function Seg<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Setup({
  busy,
  error,
  onStart,
}: {
  busy: boolean;
  error: string | null;
  onStart: (request: SetupRequest) => void;
}) {
  const [source, setSource] = useState<Source>("paste");
  const [jobDescription, setJobDescription] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [seniority, setSeniority] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [persona, setPersona] = useState<Persona>("technical");
  const [questionCount, setQuestionCount] = useState<Count>(5);
  const [more, setMore] = useState(false);

  const ready = source === "paste" ? jobDescription.trim().length >= 40 : roleTitle.trim().length >= 2;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!ready || busy) return;
    onStart({ source, jobDescription, roleTitle, seniority, difficulty, persona, questionCount });
  };

  return (
    <main
      className="wrap"
      style={{
        paddingBlock: "64px 96px",
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 420px), 1fr))",
        gap: 56,
        alignItems: "start",
      }}
    >
      <section style={{ display: "flex", flexDirection: "column", gap: 20, minWidth: 0 }}>
        <p className="label" style={{ margin: 0 }}>
          Interview practice for one specific job
        </p>
        <h1
          className="serif"
          aria-label="Walk into your next interview loaded."
          style={{ margin: 0, fontSize: "clamp(40px, 5vw, 60px)", lineHeight: 1.08, minHeight: "3.3em" }}
        >
          <span aria-hidden="true">
            Walk into your <TypedRole />
            <br />
            interview loaded<span className="dot">.</span>
          </span>
        </h1>
        <p className="muted" style={{ margin: 0, maxWidth: "46ch", fontSize: 18 }}>
          Paste the job ad. loaded reads the role, plans the questions an interviewer for it would ask, and scores each
          answer with STAR or a technical rubric.
        </p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 8 }}>
          <span className="chip">
            <span>
              <span className="mono">2</span> clicks to the first question
            </span>
          </span>
          <span className="chip">Nothing to sign up for</span>
        </div>
      </section>

      <form
        className="card"
        onSubmit={submit}
        style={{ padding: 32, display: "flex", flexDirection: "column", gap: 24, minWidth: 0 }}
        aria-label="Set up your interview"
      >
        <Seg
          label="How to describe the job"
          value={source}
          onChange={setSource}
          options={[
            { value: "paste", label: "Paste the job ad" },
            { value: "role", label: "Just the role" },
          ]}
        />

        {source === "paste" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <label className="label" htmlFor="jd">
              Job description
            </label>
            <textarea
              id="jd"
              className="field"
              rows={8}
              maxLength={12000}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the whole ad: title, responsibilities, requirements."
            />
            <span className="faint" style={{ fontSize: 14 }}>
              {jobDescription.trim().length < 40
                ? "A few lines at least, so the questions fit the job."
                : `${jobDescription.length.toLocaleString()} of 12,000 characters`}
            </span>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <label className="label" htmlFor="role">
                Job title
              </label>
              <input
                id="role"
                className="field"
                maxLength={120}
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="AI Engineer"
              />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <label className="label" htmlFor="seniority">
                Seniority <span className="faint">(optional)</span>
              </label>
              <input
                id="seniority"
                className="field"
                maxLength={40}
                value={seniority}
                onChange={(e) => setSeniority(e.target.value)}
                placeholder="Mid-level"
              />
            </div>
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <span className="label">Difficulty</span>
          <Seg
            label="Difficulty"
            value={difficulty}
            onChange={setDifficulty}
            options={[
              { value: "easy", label: "Easy" },
              { value: "medium", label: "Medium" },
              { value: "hard", label: "Hard" },
            ]}
          />
        </div>

        <div style={{ borderTop: "1px solid var(--line)", paddingTop: 16 }}>
          <button
            type="button"
            onClick={() => setMore(!more)}
            aria-expanded={more}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              minHeight: 44,
              border: 0,
              background: "transparent",
              fontWeight: 500,
              cursor: "pointer",
              padding: 0,
              flexWrap: "wrap",
              textAlign: "left",
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              style={{ transform: more ? "rotate(90deg)" : undefined, transition: "transform .15s" }}
              aria-hidden="true"
            >
              <path d="M6 3l5 5-5 5" />
            </svg>
            More options
            <span className="faint" style={{ fontWeight: 400, fontSize: 14 }}>
              {persona === "hr" ? "HR" : "Technical"} interviewer, {questionCount} questions
            </span>
          </button>
          {more && (
            <div
              className="fade-in"
              style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 20, paddingTop: 16 }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <span className="label">Interviewer</span>
                <Seg
                  label="Interviewer"
                  value={persona}
                  onChange={setPersona}
                  options={[
                    { value: "hr", label: "HR" },
                    { value: "technical", label: "Technical" },
                  ]}
                />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <span className="label">Questions</span>
                <Seg
                  label="Number of questions"
                  value={questionCount}
                  onChange={setQuestionCount}
                  options={[
                    { value: 3, label: "3" },
                    { value: 5, label: "5" },
                    { value: 8, label: "8" },
                  ]}
                />
              </div>
            </div>
          )}
        </div>

        {error && (
          <p className="error" role="alert" style={{ margin: 0 }}>
            {error}
          </p>
        )}

        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <button className="btn" type="submit" disabled={!ready || busy} aria-busy={busy}>
            {busy && <span className="spinner" aria-hidden="true" />}
            {busy ? "Planning your questions" : "Start the interview"}
          </button>
          <span className="faint" style={{ fontSize: 14 }} aria-live="polite">
            {busy ? "Reading the role, about five seconds" : null}
          </span>
        </div>
      </form>
    </main>
  );
}
