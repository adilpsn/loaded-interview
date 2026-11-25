const STEPS = [
  { title: "Paste the ad", body: "It reads the role and level." },
  { title: "Answer", body: "Questions this interviewer would ask." },
  { title: "Get scored", body: "Each answer marked, part by part." },
] as const;

function AdPanel() {
  return (
    <div className="how-art how-ad" aria-hidden="true">
      <span className="serif how-ad-title">AI Engineer</span>
      <span className="how-ad-line">
        <span className="how-bar" style={{ width: "34%" }} />
        <span className="how-hl">RAG</span>
        <span className="how-bar" style={{ width: "22%" }} />
      </span>
      <span className="how-ad-line">
        <span className="how-bar" style={{ width: "18%" }} />
        <span className="how-hl">evals</span>
        <span className="how-bar" style={{ width: "40%" }} />
      </span>
      <span className="how-ad-line">
        <span className="how-bar" style={{ width: "58%" }} />
      </span>
    </div>
  );
}

function QuestionPanel() {
  return (
    <div className="how-art how-q" aria-hidden="true">
      <span className="how-q-row">
        <span className="how-avatar">T</span>
        <span className="serif how-q-text">How do you eval RAG?</span>
      </span>
      <span className="how-answer">
        <span className="how-bar how-bar-dark" style={{ width: "88%" }} />
        <span className="how-answer-end">
          <span className="how-bar how-bar-dark" style={{ width: "52%" }} />
          <span className="caret how-caret" />
        </span>
      </span>
    </div>
  );
}

function ScorePanel() {
  const parts = [
    ["S", "strong"],
    ["T", "strong"],
    ["A", "weak"],
    ["R", "missing"],
  ] as const;
  return (
    <div className="how-art how-score" aria-hidden="true">
      <span className="mono how-score-num">
        4<span className="faint how-score-of">/5</span>
      </span>
      <span className="how-star">
        {parts.map(([letter, level]) => (
          <span key={letter} className={`level level-${level} how-star-cell`}>
            {letter}
          </span>
        ))}
      </span>
    </div>
  );
}

const ART = [AdPanel, QuestionPanel, ScorePanel];

export function HowItWorks() {
  return (
    <ol className="how" aria-label="How loaded works">
      {STEPS.map((step, i) => {
        const Art = ART[i];
        return (
          <li key={step.title} className="how-card fade-in" style={{ animationDelay: `${i * 120}ms` }}>
            <Art />
            <span className="how-caption">
              <span className="how-title">
                <span className="mono how-num">{i + 1}</span>
                {step.title}
              </span>
              <span className="how-body">{step.body}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
