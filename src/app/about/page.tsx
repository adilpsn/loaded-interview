import type { Metadata } from "next";
import Link from "next/link";
import { LogoMark, Wordmark } from "@/components/Logo";
import "./about.css";

export const metadata: Metadata = {
  title: "How loaded. is built",
  description: "The architecture, evaluations and decisions behind loaded., an AI interview coach.",
};

const STATS = [
  { value: "0.90", label: "agreement with golden scores", detail: "quadratic weighted kappa, 30 answers, 3 runs" },
  { value: "0 / 870", label: "invalid outputs", detail: "with a strict JSON schema" },
  { value: "$0.00028", label: "to grade one answer", detail: "gpt-6-luna, minimal reasoning" },
  { value: "31x", label: "cheaper than Sonnet 5.5", detail: "and no less accurate" },
  { value: "25 / 25", label: "guard cases passed", detail: "genuine, off-topic and injected" },
];

const CALLS = [
  { name: "Guard", note: "on topic, off topic or injection" },
  { name: "Question plan", note: "role, level, typed questions" },
  { name: "Grade answer", note: "score, STAR or rubric", parallel: true },
  { name: "Follow-up", note: "probe a gap, or none", parallel: true },
  { name: "Stronger answer", note: "on request, your own story" },
];

const EVAL_STEPS = ["30 labelled answers", "5 prompts, 3 models, reasoning efforts", "Kappa and a pairwise judge", "Ship the cheapest that ties"];

const DECISIONS = [
  {
    title: "Persona prompt",
    badge: "won 20 to 5",
    body: "Five techniques tied on accuracy. Persona won the judge on feedback quality; self-critique cost 2.3x for nothing.",
  },
  {
    title: "A small model",
    badge: "31x cheaper",
    body: "Sonnet 5.5 and gpt-6.1-sol were no more accurate than gpt-6-luna at 31x and 20x the price.",
  },
  {
    title: "Minimal reasoning",
    badge: "same accuracy",
    body: "Matched high effort, faster and cheaper. Temperature is silently dropped by the router, so it was never a lever.",
  },
  {
    title: "Strict JSON schema",
    badge: "0 invalid",
    body: "Without it the model invented field values. With it every one of 870 assessments parsed.",
  },
  {
    title: "Server-side state",
    badge: "no forged turns",
    body: "The browser sends only the latest answer. The server rebuilds every prompt, so nobody can inject an assistant turn.",
  },
  {
    title: "Coach only when it helps",
    badge: "1.8 to 3.2",
    body: "Stronger answers lifted weak answers but slightly lowered 5/5 ones, so neither coaching step is offered at 5.",
  },
];

const LAYERS = [
  { name: "Code rules", note: "length limits, hidden characters, fake delimiter tags" },
  { name: "Classifier", note: "every job ad, CV, answer and reply is labelled first" },
  { name: "Defensive prompts", note: "user text is delimited and treated as data" },
  { name: "Spend caps", note: "per session, per question and server-wide" },
];

const LIMITS = [
  "The golden labels were drafted by an LLM and checked by one person, so 0.90 is agreement with one reviewer's judgement.",
  "The judge model is not yet checked against human verdicts.",
  "No accounts: sessions expire after 24 hours.",
];

const STACK = ["Next.js 16", "React 19", "TypeScript", "Zod schemas", "OpenRouter", "Upstash Redis", "Vercel", "Vitest", "Playwright"];

function Arrow() {
  return (
    <span className="flow-arrow" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="20" height="20">
        <path d="M4 12h15m-5-5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export default function About() {
  return (
    <>
      <header className="wrap" style={{ paddingTop: 24 }}>
        <div className="header-bar">
          <Link href="/" className="logo" aria-label="loaded, go to the app">
            <LogoMark />
            <Wordmark />
          </Link>
          <Link href="/" className="btn btn-small">
            Try an interview
          </Link>
        </div>
      </header>

      <main className="wrap about">
        <section className="about-hero">
          <span className="label">How it&apos;s built</span>
          <h1 className="serif about-title">
            An interview coach where every AI choice was <em>tested</em>, not guessed.
          </h1>
          <p className="about-lede muted">
            loaded. turns a job ad into a mock interview and scores each answer. Here is how a request flows, what was
            measured, and what each decision rests on.
          </p>
        </section>

        <ul className="stats" aria-label="Key numbers">
          {STATS.map((s) => (
            <li key={s.label} className="stat">
              <span className="mono stat-value">{s.value}</span>
              <span className="stat-label">{s.label}</span>
              <span className="faint stat-detail">{s.detail}</span>
            </li>
          ))}
        </ul>

        <section className="about-section" aria-labelledby="flow">
          <h2 id="flow" className="serif about-h2">
            How a request flows
          </h2>
          <div className="flow">
            <div className="flow-node">
              <span className="flow-kicker mono">01</span>
              <span className="flow-name">Browser</span>
              <span className="flow-note">Sends the setup and the latest answer. Never sees the API key.</span>
            </div>
            <Arrow />
            <div className="flow-node">
              <span className="flow-kicker mono">02</span>
              <span className="flow-name">Next.js route</span>
              <span className="flow-note">Owns the session and rebuilds every prompt.</span>
              <span className="flow-store">
                <span className="flow-store-dot" aria-hidden="true" />
                Upstash Redis: sessions, spend counter
              </span>
            </div>
            <Arrow />
            <div className="flow-node flow-node-dark">
              <span className="flow-kicker mono">03</span>
              <span className="flow-name">Five model calls</span>
              <ul className="flow-calls">
                {CALLS.map((c) => (
                  <li key={c.name} className={c.parallel ? "flow-call flow-call-par" : "flow-call"}>
                    <span>{c.name}</span>
                    <span className="flow-call-note">{c.note}</span>
                  </li>
                ))}
              </ul>
              <span className="flow-note flow-note-dark">
                gpt-6-luna via OpenRouter, strict JSON schema. Grading and the follow-up run in parallel.
              </span>
            </div>
          </div>
        </section>

        <section className="about-section" aria-labelledby="decisions">
          <h2 id="decisions" className="serif about-h2">
            Decisions, and the test behind each
          </h2>
          <ol className="eval-steps" aria-label="How choices were tested">
            {EVAL_STEPS.map((step, i) => (
              <li key={step}>
                <span className="mono eval-num">{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
          <ul className="decisions">
            {DECISIONS.map((d) => (
              <li key={d.title} className="decision">
                <span className="decision-top">
                  <span className="decision-title">{d.title}</span>
                  <span className="mono decision-badge">{d.badge}</span>
                </span>
                <span className="decision-body">{d.body}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="about-section" aria-labelledby="security">
          <h2 id="security" className="serif about-h2">
            Four layers against misuse
          </h2>
          <ol className="layers">
            {LAYERS.map((l, i) => (
              <li key={l.name} className="layer">
                <span className="mono layer-num">{i + 1}</span>
                <span className="layer-name">{l.name}</span>
                <span className="layer-note">{l.note}</span>
              </li>
            ))}
          </ol>
          <p className="about-aside muted">
            A job-ad link is fetched only from public addresses, with every DNS answer and redirect checked. A CV is used
            once to plan the questions and is never stored.
          </p>
        </section>

        <section className="about-section about-split" aria-labelledby="limits">
          <div>
            <h2 id="limits" className="serif about-h2">
              Known limits
            </h2>
            <ul className="limits">
              {LIMITS.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="serif about-h2">Stack</h2>
            <ul className="stack">
              {STACK.map((s) => (
                <li key={s} className="chip">
                  {s}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="about-cta">
          <p className="serif about-cta-title">See it score an answer.</p>
          <Link href="/" className="btn">
            Try an interview
          </Link>
          <span className="faint" style={{ fontSize: 14 }}>
            Built for Turing College, Sprint 1. Takes about five minutes.
          </span>
        </section>
      </main>
    </>
  );
}
