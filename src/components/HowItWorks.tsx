const STEPS = ["See the gaps", "Practise", "Get scored"] as const;

const STAR = [
  ["S", "strong"],
  ["T", "strong"],
  ["A", "weak"],
  ["R", "missing"],
] as const;

export function HowItWorks() {
  return (
    <ol className="how" aria-label="How loaded works">
      <li className="how-sheet how-sheet-ad">
        <span className="mono how-tag">01 See the gaps</span>
        <span className="serif how-sheet-title">UX Designer</span>
        <span className="how-lines" aria-hidden="true">
          <span className="how-line">
            <span className="how-bar" style={{ width: "22%" }} />
            <span className="how-hl">Figma</span>
            <span className="how-bar" style={{ width: "30%" }} />
          </span>
          <span className="how-line">
            <span className="how-bar" style={{ width: "14%" }} />
            <span className="how-hl">research</span>
            <span className="how-bar" style={{ width: "34%" }} />
          </span>
          <span className="how-line">
            <span className="how-bar" style={{ width: "62%" }} />
          </span>
        </span>
      </li>
      <li className="how-sheet how-sheet-q">
        <span className="mono how-tag">02 Practise</span>
        <span className="serif how-sheet-q-text">When did research change your design?</span>
        <span className="how-reply" aria-hidden="true">
          <span className="how-bar how-bar-dark" style={{ width: "86%" }} />
          <span className="how-line">
            <span className="how-bar how-bar-dark" style={{ width: "48%" }} />
            <span className="caret how-caret" />
          </span>
        </span>
      </li>
      <li className="how-sheet how-sheet-score">
        <span className="mono how-tag">03 Get scored</span>
        <span className="mono how-score-num">
          4<span className="faint how-score-of">/5</span>
        </span>
        <span className="how-star">
          {STAR.map(([letter, level]) => (
            <span key={letter} className={"level level-" + level + " how-star-cell"}>
              {letter}
            </span>
          ))}
        </span>
      </li>
      <li className="how-cap">
        {STEPS.map((label, i) => (
          <span key={label}>
            <span className="mono how-num">{i + 1}</span>
            {label}
          </span>
        ))}
      </li>
    </ol>
  );
}

const GUIDE = [
  ["Paste the job ad", "Or read it from a link, or just type the job title. Add your CV so Gap Lab can show where you stand."],
  [
    "Read your prep brief (Gap Lab)",
    "The skills the role tests, how each is likely tested, and your standing on each, backed by quotes from your CV. No CV? Rate yourself. Practise any gap in one click.",
  ],
  [
    "Answer, get scored, try again",
    "Type or speak. Each answer is scored on STAR or a technical rubric, with a stronger answer built from your own story, up to three tries, and the follow-up an interviewer would ask.",
  ],
  [
    "Keep your progress",
    "A scorecard sums up the interview. History keeps your briefs and the last day's interviews in this browser. Export a brief as a file to keep it or move it, and import it back later.",
  ],
] as const;

const EXTRAS = [
  "Easy, medium or hard",
  "HR or technical interviewer",
  "3, 5 or 8 questions",
  "Voice answers in Chrome, Edge and Safari",
  "Skip the brief and go straight to the interview",
  "Your CV is never stored on our servers",
] as const;

export function HowToUse() {
  return (
    <details className="guide">
      <summary>
        <span className="guide-icon" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2Z" />
            <path d="M9 7h6M9 11h4" />
          </svg>
        </span>
        <span className="guide-head">
          <span className="guide-title">How to use loaded</span>
          <span className="guide-sub">The workflow, Gap Lab, scoring, History and export</span>
        </span>
        <svg className="guide-chev" width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M6 3l5 5-5 5" />
        </svg>
      </summary>
      <div className="guide-body">
        <HowItWorks />
        <ol className="guide-steps">
          {GUIDE.map(([title, text], i) => (
            <li key={title}>
              <span className="mono guide-num">{i + 1}</span>
              <span>
                <span className="guide-step-title">{title}</span>
                <span className="muted guide-step-text">{text}</span>
              </span>
            </li>
          ))}
        </ol>
        <div className="guide-extras">
          <span className="label">Also worth knowing</span>
          <ul>
            {EXTRAS.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      </div>
    </details>
  );
}
