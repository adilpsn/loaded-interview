"use client";

import { useState } from "react";
import type { Requirement, Standing } from "@/lib/brief/schema";
import { usd } from "./api";
import "./brief.css";
import { practiceOf, practiseFirst, standingOf, type SavedBrief } from "./gaps";
import { downloadBrief } from "./transfer";

const CV_LABEL: Record<Standing, string> = { shown: "In your CV", partial: "Partly in your CV", not_shown: "Not in your CV yet" };
const YOU_LABEL: Record<Standing, string> = { shown: "You: done it", partial: "You: partly", not_shown: "You: not yet" };
const RATING_OPTIONS: Array<{ value: Standing; label: string }> = [
  { value: "shown", label: "Done it" },
  { value: "partial", label: "Partly" },
  { value: "not_shown", label: "Not yet" },
];
const WEIGHT_LABEL = { high: "High", medium: "Medium", light: "Light" } as const;
const PILL_CLASS: Record<Standing, string> = { shown: "level-strong", partial: "level-weak", not_shown: "level-missing" };

function StandingPill({ saved, requirement }: { saved: SavedBrief; requirement: Requirement }) {
  const { standing, source } = standingOf(saved, requirement);
  if (!standing) return <span className="level level-unrated">Not rated</span>;
  return <span className={`level ${PILL_CLASS[standing]}`}>{source === "cv" ? CV_LABEL[standing] : YOU_LABEL[standing]}</span>;
}

function Trend({ scores }: { scores: number[] }) {
  if (!scores.length) return null;
  const shown = scores.slice(-4);
  const first = scores[0];
  const last = scores[scores.length - 1];
  const note = scores.length < 2 || last > first ? " / 5" : last === first ? " no change yet" : " lower than your first";
  return (
    <span className="trend" aria-label={`Practice scores: ${scores.join(", ")} out of 5`}>
      <span className="mono">{shown.join(" → ")}</span>
      <span className="faint">{note}</span>
    </span>
  );
}

function PractiseButton({ id, skill, busyId, onPractise, ghost }: { id: string; skill: string; busyId: string | null; onPractise: (id: string) => void; ghost?: boolean }) {
  const busy = busyId === id;
  return (
    <button
      type="button"
      className={`btn btn-small${ghost ? " btn-ghost" : ""}`}
      onClick={() => onPractise(id)}
      disabled={busyId !== null}
      aria-busy={busy}
      aria-label={`Practise ${skill}`}
    >
      {busy && <span className="spinner" aria-hidden="true" />}
      {busy ? "Planning" : "Practise"}
    </button>
  );
}

function SkillRow({
  saved,
  requirement,
  busyId,
  onPractise,
  onRate,
}: {
  saved: SavedBrief;
  requirement: Requirement;
  busyId: string | null;
  onPractise: (id: string) => void;
  onRate: (id: string, standing: Standing) => void;
}) {
  const [open, setOpen] = useState(false);
  const scores = practiceOf(saved, requirement.id);
  const rating = saved.ratings[requirement.id];
  const bodyId = `skill-${requirement.id}`;
  return (
    <li className="skill">
      <button type="button" className="skill-toggle" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen(!open)}>
        <svg className="chev" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M6 3l5 5-5 5" />
        </svg>
        <span className="skill-title">
          <span className="skill-name">{requirement.skill}</span>
          <span className={`weight weight-${requirement.weight}`}>{WEIGHT_LABEL[requirement.weight]}</span>
        </span>
        <span className="skill-status">
          <Trend scores={scores} />
          <StandingPill saved={saved} requirement={requirement} />
        </span>
      </button>
      {open && (
        <div id={bodyId} className="skill-body fade-in">
          <dl className="skill-facts">
            <div>
              <dt className="label">The ad says</dt>
              <dd>{requirement.adSays}</dd>
            </div>
            <div>
              <dt className="label">How it&apos;s likely tested</dt>
              <dd>{requirement.howTested}</dd>
            </div>
          </dl>
          {requirement.cv ? (
            <div className="evidence">
              <span className="label">From your CV</span>
              {requirement.cv.evidence.map((quote) => (
                <blockquote key={quote} className="quote">
                  {quote}
                </blockquote>
              ))}
              <p className="muted evidence-note">{requirement.cv.note}</p>
            </div>
          ) : (
            <div className="evidence">
              <span className="label" id={`rate-${requirement.id}`}>
                Your rating
              </span>
              <div className="seg rating-seg" role="group" aria-labelledby={`rate-${requirement.id}`}>
                {RATING_OPTIONS.map((o) => (
                  <button key={o.value} type="button" aria-pressed={rating === o.value} onClick={() => onRate(requirement.id, o.value)}>
                    {o.label}
                  </button>
                ))}
              </div>
              <p className="faint evidence-note">Only you set this. It stays in this browser.</p>
            </div>
          )}
          <div className="skill-foot">
            <PractiseButton id={requirement.id} skill={requirement.skill} busyId={busyId} onPractise={onPractise} />
            <span className="faint">Three questions on this skill only, scored like the interview.</span>
          </div>
        </div>
      )}
    </li>
  );
}

export function PrepBrief({
  saved,
  busy,
  busyId,
  error,
  onStart,
  onPractise,
  onRate,
  onEdit,
}: {
  saved: SavedBrief;
  busy: boolean;
  busyId: string | null;
  error: string | null;
  onStart: () => void;
  onPractise: (id: string) => void;
  onRate: (id: string, standing: Standing) => void;
  onEdit: () => void;
}) {
  const { brief } = saved;
  const first = practiseFirst(saved);
  const unrated = brief.requirements.filter((r) => !standingOf(saved, r).standing).length;
  const [copied, setCopied] = useState(false);
  const working = busy || busyId !== null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(brief.questionsToAsk.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <main className="wrap brief">
      <section className="brief-head">
        <div className="brief-intro">
          <p className="label" style={{ margin: 0 }}>
            Prep brief · {brief.targetRole.seniority}
          </p>
          <h1 className="serif brief-title">
            {brief.targetRole.title}
            {brief.targetRole.company ? ` at ${brief.targetRole.company}` : ""}
            <span className="dot">.</span>
          </h1>
          <p className="muted brief-summary">{brief.summary}</p>
        </div>
        <div className="brief-actions">
          <button className="btn" type="button" onClick={onStart} disabled={working} aria-busy={busy}>
            {busy && <span className="spinner" aria-hidden="true" />}
            {busy ? "Planning your questions" : "Start the interview"}
          </button>
          <button className="btn btn-ghost" type="button" onClick={onEdit} disabled={working}>
            Edit the role
          </button>
        </div>
      </section>

      {error && (
        <p className="error" role="alert" style={{ margin: 0 }}>
          {error}
        </p>
      )}

      <section className="card brief-card">
        <div className="brief-card-head">
          <h2 className="serif brief-h2">Practise these first</h2>
          <p className="faint brief-sub">
            {brief.usedCv
              ? "Ranked by how much the interview will test each skill and how much your CV shows it."
              : "Ranked by how much the interview will test each skill and how you rated yourself."}
          </p>
        </div>
        {!brief.usedCv && (
          <div className="nocv">
            <p style={{ margin: 0 }}>
              <strong>Add your CV to see where you stand.</strong> Without it, loaded makes no claims about you: rate yourself on each
              skill below instead.
            </p>
            <button type="button" className="link-btn" onClick={onEdit}>
              Add your CV
            </button>
          </div>
        )}
        {first.length ? (
          <ol className="first-list">
            {first.map((r) => {
              const { standing, source } = standingOf(saved, r);
              return (
                <li key={r.id} className="first-item">
                  <div className="first-text">
                    <span className="first-name">{r.skill}</span>
                    <span className="faint first-why">
                      {source === "cv" ? r.cv!.note : `You rated this ${standing === "partial" ? "partly" : standing === "shown" ? "done it" : "not yet"}.`}
                    </span>
                  </div>
                  <span className="first-status">
                    <Trend scores={practiceOf(saved, r.id)} />
                    <StandingPill saved={saved} requirement={r} />
                  </span>
                  <PractiseButton id={r.id} skill={r.skill} busyId={busyId} onPractise={onPractise} ghost />
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="muted" style={{ margin: 0 }}>
            Rate yourself on a skill below and the ones to practise first appear here.
          </p>
        )}
        {!brief.usedCv && unrated > 0 && first.length > 0 && (
          <p className="faint" style={{ margin: 0, fontSize: 14 }}>
            {unrated} {unrated === 1 ? "skill isn't" : "skills aren't"} rated yet.
          </p>
        )}
      </section>

      <section className="card brief-card">
        <div className="brief-card-head">
          <h2 className="serif brief-h2">Skills the ad tests</h2>
          <p className="faint brief-sub">Weight is how much interview time a skill is likely to get. Open one for the details.</p>
        </div>
        <ul className="skill-list">
          {brief.requirements.map((r) => (
            <SkillRow key={r.id} saved={saved} requirement={r} busyId={busyId} onPractise={onPractise} onRate={onRate} />
          ))}
        </ul>
      </section>

      <div className="brief-more-grid">
        <details className="card brief-more">
          <summary>
            <svg className="chev" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M6 3l5 5-5 5" />
            </svg>
            <span className="serif brief-h3">Likely interview stages</span>
            <span className="faint">{brief.stages.length} stages</span>
          </summary>
          <ol className="stage-list">
            {brief.stages.map((s, i) => (
              <li key={s.name}>
                <span className="mono stage-num">{i + 1}</span>
                <span>
                  <span className="stage-name">{s.name}</span>
                  <span className="muted stage-focus">{s.focus}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="faint brief-note">Typical for roles like this, not this company&apos;s confirmed process.</p>
        </details>
        <details className="card brief-more">
          <summary>
            <svg className="chev" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M6 3l5 5-5 5" />
            </svg>
            <span className="serif brief-h3">Questions to ask them</span>
            <span className="faint">{brief.questionsToAsk.length} questions</span>
          </summary>
          <ul className="ask-list">
            {brief.questionsToAsk.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
          <button type="button" className="btn btn-small btn-ghost brief-copy" onClick={copy}>
            {copied ? "Copied" : "Copy questions"}
          </button>
        </details>
      </div>

      <div className="brief-foot">
        <p className="faint mono" style={{ margin: 0, fontSize: 14 }}>
          Brief cost {usd(brief.costUsd)} on gpt-6-luna
          {brief.usedCv ? " · CV quotes are kept in this browser only" : ""}
        </p>
        <button type="button" className="link-btn" onClick={() => downloadBrief(saved)}>
          Export this brief
        </button>
      </div>
    </main>
  );
}
