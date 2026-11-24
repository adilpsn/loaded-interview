import { LogoMark, Wordmark } from "./Logo";

export type Step = "setup" | "interview" | "scorecard";
const STEPS: Array<{ id: Step; label: string }> = [
  { id: "setup", label: "1. Setup" },
  { id: "interview", label: "2. Interview" },
  { id: "scorecard", label: "3. Scorecard" },
];

export function Header({ step, onHome }: { step: Step; onHome: () => void }) {
  const current = STEPS.findIndex((s) => s.id === step);
  return (
    <header className="wrap" style={{ paddingTop: 24 }}>
      <div className="header-bar">
        <button type="button" className="logo" onClick={onHome} aria-label="loaded, start a new session">
          <LogoMark />
          <Wordmark />
        </button>
        <nav aria-label="Steps">
          <ol className="steps">
            {STEPS.map((s, i) => (
              <li key={s.id} aria-current={i === current ? "step" : undefined} className={i < current ? "done" : undefined}>
                {s.label}
                {i === current && <span className="sr-only"> of {STEPS.length}</span>}
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </header>
  );
}
