import Link from "next/link";
import { LogoMark, Wordmark } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

export type Step = "setup" | "brief" | "interview" | "scorecard";
export type View = Step | "history";
const STEPS: Array<{ id: Step; label: string; short?: string }> = [
  { id: "setup", label: "Setup" },
  { id: "brief", label: "Prep brief", short: "Brief" },
  { id: "interview", label: "Interview" },
  { id: "scorecard", label: "Scorecard" },
];

type NavProps = {
  step: View;
  hasSession: boolean;
  hasBrief: boolean;
  onNavigate: (view: View) => void;
};

export function Header({ step, hasSession, hasBrief, onNavigate }: NavProps) {
  return (
    <header className="wrap" style={{ paddingTop: 24 }}>
      <div className="header-bar">
        <button type="button" className="logo" onClick={() => onNavigate("setup")} aria-label="loaded, go to setup">
          <LogoMark />
          <Wordmark />
        </button>
        <StepsNav step={step} hasSession={hasSession} hasBrief={hasBrief} onNavigate={onNavigate} />
        <div className="header-links">
          <button
            type="button"
            className="history-link"
            aria-current={step === "history" ? "page" : undefined}
            aria-label="History"
            onClick={() => onNavigate("history")}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            <span className="history-label">History</span>
          </button>
          <Link href="/about" className="about-link">
            <span className="step-long">How it&apos;s built</span>
            <span className="step-short">About</span>
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

export function StepsNav({ step, hasSession, hasBrief, onNavigate }: NavProps) {
  return (
    <nav aria-label="Steps" className="steps-nav">
      <ol className="steps">
        {STEPS.map((s, i) => {
          const current = s.id === step;
          const available = s.id === "setup" || (s.id === "brief" ? hasBrief : hasSession);
          return (
            <li key={s.id}>
              <button
                type="button"
                aria-current={current ? "step" : undefined}
                disabled={!available}
                title={available ? undefined : s.id === "brief" ? "Build a prep brief first" : "Start an interview first"}
                onClick={() => onNavigate(s.id)}
              >
                <span className="mono step-num">{i + 1}</span>
                {s.short ? (
                  <>
                    <span className="step-long">{s.label}</span>
                    <span className="step-short">{s.short}</span>
                  </>
                ) : (
                  s.label
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}