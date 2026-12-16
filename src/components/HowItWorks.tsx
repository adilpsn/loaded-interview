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
