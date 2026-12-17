"use client";

import { useState } from "react";
import type { Session, SetupRequest } from "./api";
import type { SavedBrief } from "./gaps";
import { HowToUse } from "./HowItWorks";
import { EXAMPLE_JOB } from "./exampleJob";
import { CvField, JobUrlImport } from "./SetupExtras";
import { TypedRole } from "./TypedRole";
import { WhyLoaded } from "./WhyLoaded";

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
  inProgress,
  onResume,
  savedBrief,
  onOpenBrief,
}: {
  busy: boolean;
  error: string | null;
  onStart: (request: SetupRequest, mode: "brief" | "interview") => void;
  inProgress: Session | null;
  onResume: () => void;
  savedBrief: SavedBrief | null;
  onOpenBrief: () => void;
}) {
  const [source, setSource] = useState<Source>("paste");
  const [jobDescription, setJobDescription] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [seniority, setSeniority] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [persona, setPersona] = useState<Persona>("technical");
  const [questionCount, setQuestionCount] = useState<Count>(5);
  const [more, setMore] = useState(false);
  const [cv, setCv] = useState("");
  const [mode, setMode] = useState<"brief" | "interview">("brief");
  const [fromLink, setFromLink] = useState(false);

  const ready = source === "paste" ? jobDescription.trim().length >= 40 : roleTitle.trim().length >= 2;

  const submit = (event: React.FormEvent, chosen: "brief" | "interview" = "brief") => {
    event.preventDefault();
    if (!ready || busy) return;
    setMode(chosen);
    onStart({ source, jobDescription, roleTitle, seniority, difficulty, persona, questionCount, cv: cv.trim() || undefined }, chosen);
  };

  return (
    <main className="wrap setup-grid">
      <section className="setup-hero">
        <h1
          className="serif hero-title"
          aria-label="Walk into your next interview loaded."
        >
          <span aria-hidden="true">
            <span className="hero-line">Walk into</span>
            <span className="hero-line hero-role">
              your <TypedRole />
            </span>
            <span className="hero-line">
              interview loaded<span className="dot">.</span>
            </span>
          </span>
        </h1>
        <p className="muted hero-sub">
          Practise the questions this role&apos;s interviewer would ask, see where your CV stands, and get every answer scored.
        </p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <span className="chip">
            <span>
              <span className="mono">2</span> clicks to the first question
            </span>
          </span>
          <span className="chip">Nothing to sign up for</span>
        </div>
      </section>
      <section className="setup-more">
        <HowToUse />
        <WhyLoaded />
      </section>

      <form
        className="card setup-form"
        onSubmit={submit}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit(e);
        }}
        style={{ padding: 32, minWidth: 0 }}
        aria-label="Set up your interview"
      >
        <fieldset className="plain" disabled={busy} style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {savedBrief && (
            <div className="resume-bar">
              <span style={{ minWidth: 0 }}>
                <span style={{ display: "block", fontWeight: 500 }}>Your prep brief</span>
                <span className="muted">
                  {savedBrief.brief.targetRole.title}, {savedBrief.brief.requirements.length} skills
                </span>
              </span>
              <button type="button" className="btn btn-small" onClick={onOpenBrief}>
                Open
              </button>
            </div>
          )}
          {inProgress && (
            <div className="resume-bar">
              <span style={{ minWidth: 0 }}>
                <span style={{ display: "block", fontWeight: 500 }}>Interview in progress</span>
                <span className="muted">
                  {inProgress.targetRole.title}, {Object.keys(inProgress.answers).length} of {inProgress.questions.length} answered
                </span>
              </span>
              <button type="button" className="btn btn-small" onClick={onResume}>
                Resume
              </button>
            </div>
          )}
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
              <div className="faint link-reveal">
                {jobDescription.trim().length < 40 ? (
                  <span className="example-hint">
                    No ad to hand?
                    <button type="button" className="link-btn" onClick={() => setJobDescription(EXAMPLE_JOB)}>
                      Try an example
                    </button>
                  </span>
                ) : (
                  <span>{jobDescription.length.toLocaleString()} of 12,000 characters</span>
                )}
                {!fromLink && (
                  <span className="example-hint">
                    Have a link?
                    <button type="button" className="link-btn" onClick={() => setFromLink(true)}>
                      Read the ad from it
                    </button>
                  </span>
                )}
              </div>
              {fromLink && <JobUrlImport onText={setJobDescription} autoFocus />}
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

          <CvField value={cv} onChange={setCv} />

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
            <button className="btn" type="submit" disabled={!ready || busy} aria-busy={busy && mode === "brief"}>
              {busy && mode === "brief" && <span className="spinner" aria-hidden="true" />}
              {busy && mode === "brief" ? "Reading the role" : "Build my prep brief"}
            </button>
            <button
              className="link-btn"
              style={{ paddingInline: 0 }}
              type="button"
              disabled={!ready || busy}
              aria-busy={busy && mode === "interview"}
              onClick={(e) => submit(e, "interview")}
            >
              {busy && mode === "interview" ? "Planning your questions" : "Skip to the interview"}
            </button>
            <span className="faint shortcut" aria-live="polite">
              {busy ? (
                mode === "interview" ? "About five seconds" : cv.trim() ? "Matching the role to your CV, about ten seconds" : "Reading the role, about ten seconds"
              ) : !ready ? (
                source === "paste" ? "Paste a few lines of the ad to start" : "Add a job title to start"
              ) : (
                <>
                  or <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>Enter</kbd>
                </>
              )}
            </span>
          </div>
        </fieldset>
      </form>
    </main>
  );
}
