import Link from "next/link";
import { LogoMark, Wordmark } from "./Logo";

export type Step = "setup" | "brief" | "interview" | "scorecard";
const STEPS: Array<{ id: Step; label: string; short?: string }> = [
  { id: "setup", label: "Setup" },
  { id: "brief", label: "Prep brief", short: "Brief" },
  { id: "interview", label: "Interview" },
  { id: "scorecard", label: "Scorecard" },
];

type NavProps = {
  step: Step;
  hasSession: boolean;
  hasBrief: boolean;
  onNavigate: (step: Step) => void;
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
        <Link href="/about" className="about-link">
          How it&apos;s built
        </Link>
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
