import Link from "next/link";
import { LogoMark, Wordmark } from "./Logo";

export type Step = "setup" | "interview" | "scorecard";
const STEPS: Array<{ id: Step; label: string }> = [
  { id: "setup", label: "Setup" },
  { id: "interview", label: "Interview" },
  { id: "scorecard", label: "Scorecard" },
];

type NavProps = {
  step: Step;
  hasSession: boolean;
  onNavigate: (step: Step) => void;
};

export function Header({ step, hasSession, onNavigate }: NavProps) {
  return (
    <header className="wrap" style={{ paddingTop: 24 }}>
      <div className="header-bar">
        <button type="button" className="logo" onClick={() => onNavigate("setup")} aria-label="loaded, go to setup">
          <LogoMark />
          <Wordmark />
        </button>
        <StepsNav step={step} hasSession={hasSession} onNavigate={onNavigate} />
        <Link href="/about" className="about-link">
          How it&apos;s built
        </Link>
      </div>
    </header>
  );
}

export function StepsNav({ step, hasSession, onNavigate }: NavProps) {
  return (
    <nav aria-label="Steps" className="steps-nav">
      <ol className="steps">
        {STEPS.map((s, i) => {
          const current = s.id === step;
          const available = s.id === "setup" || hasSession;
          return (
            <li key={s.id}>
              <button
                type="button"
                aria-current={current ? "step" : undefined}
                disabled={!available}
                title={available ? undefined : "Start an interview first"}
                onClick={() => onNavigate(s.id)}
              >
                <span className="mono step-num">{i + 1}</span>
                {s.label}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
