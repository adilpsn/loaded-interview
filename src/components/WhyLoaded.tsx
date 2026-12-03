const ROWS = [
  ["You write the prompt", "Tested prompts that target the job's key points and your CV"],
  ["Praises the answer", "Scores each part like a real interviewer (STAR, technical rubric)"],
  ["Rewrites it with made-up wins", "Keeps your facts, marks the gaps"],
  ["Waits for your next message", "Asks the follow-up you'd get"],
] as const;

export function WhyLoaded() {
  return (
    <section className="why" aria-labelledby="why-title">
      <h2 id="why-title" className="why-title">
        Why not just ask ChatGPT or Claude?
      </h2>
      <table className="vs">
        <thead>
          <tr>
            <th scope="col" className="vs-them">
              A general chatbot
            </th>
            <th scope="col" className="vs-us">
              loaded.
            </th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map(([them, us]) => (
            <tr key={them}>
              <td className="vs-them">{them}</td>
              <td className="vs-us">{us}</td>
            </tr>
          ))}
          <tr className="vs-example">
            <td className="vs-them">
              <span className="vs-example-tag">e.g. same answer</span>
              <span className="vs-example-chat">
                “Great answer! You clearly showed leadership. Here&apos;s a more polished version…”
              </span>
            </td>
            <td className="vs-us">
              <span className="vs-example-tag">e.g. same answer</span>
              <span className="vs-example-score">
                <span className="mono vs-example-num">
                  3<span className="faint vs-example-of">/5</span>
                </span>
                <span className="level level-missing">Result missing</span>
              </span>
              <span className="serif vs-example-followup">“What changed for users after you shipped it?”</span>
            </td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
