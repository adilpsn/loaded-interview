import { usd, type Session } from "./api";

const STAR_KEYS = ["situation", "task", "action", "result"] as const;
const CRITERIA = [
  ["correctness", "Correctness"],
  ["depth", "Depth"],
  ["clarity", "Clarity"],
  ["role_relevance", "Role fit"],
] as const;

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

export function Scorecard({
  session,
  skills,
  onBack,
  onRestart,
  onBrief,
}: {
  session: Session;
  skills: Record<string, string>;
  onBack: () => void;
  onRestart: () => void;
  onBrief?: () => void;
}) {
  const records = session.questions.map((q, i) => ({ q, i, record: session.answers[i] }));
  const answered = records.filter((r) => r.record);
  const average = answered.length ? mean(answered.map((r) => r.record!.feedback.overallScore)) : null;
  const stars = answered.map((r) => r.record!.feedback.star).filter((s) => s !== null);
  const rubrics = answered.flatMap((r) => r.record!.feedback.rubric ?? []);
  const focus = [
    ...new Set(
      [...answered]
        .sort((a, b) => a.record!.feedback.overallScore - b.record!.feedback.overallScore)
        .flatMap((r) => r.record!.feedback.improvements.slice(0, 1)),
    ),
  ].slice(0, 3);
  const bySkill = Object.entries(
    answered.reduce<Record<string, number[]>>((groups, r) => {
      const id = r.q.requirementId;
      if (id && skills[id]) (groups[id] ??= []).push(r.record!.feedback.overallScore);
      return groups;
    }, {}),
  )
    .map(([id, scores]) => ({ id, skill: skills[id], avg: mean(scores), count: scores.length }))
    .sort((a, b) => a.avg - b.avg);

  return (
    <main className="wrap" style={{ paddingBlock: "48px 96px", display: "flex", flexDirection: "column", gap: 32 }}>
      <section style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 24, flexWrap: "wrap" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 0 }}>
          <p className="label" style={{ margin: 0 }}>
            {session.targetRole.title}
            {session.targetRole.company ? `, ${session.targetRole.company}` : ""} · {session.persona === "hr" ? "HR" : "Technical"}{" "}
            interviewer · {session.difficulty[0].toUpperCase() + session.difficulty.slice(1)} difficulty
          </p>
          <h1 className="serif" style={{ margin: 0, fontSize: "clamp(36px, 4.5vw, 52px)", lineHeight: 1.08 }}>
            Your scorecard<span className="dot">.</span>
          </h1>
          <p className="muted" style={{ margin: 0 }}>
            {answered.length} of {session.questions.length} questions answered
          </p>
        </div>
        {average !== null && (
          <span className="score-summary">
            <span className="mono" style={{ fontSize: 64, fontWeight: 500, lineHeight: 1 }} aria-label={`Average score ${average.toFixed(1)} out of 5`}>
              {average.toFixed(1)}
              <span className="faint" style={{ fontSize: 26 }}> / 5</span>
            </span>
            <span className="faint" style={{ fontSize: 14 }}>
              Average of {answered.length} {answered.length === 1 ? "answer" : "answers"}
            </span>
          </span>
        )}
      </section>

      {answered.length === 0 ? (
        <section className="card" style={{ padding: 28 }}>
          <p style={{ margin: 0 }}>No answers yet, so there is nothing to score. Go back and answer at least one question.</p>
        </section>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))", gap: 20 }}>
          {focus.length > 0 && (
            <section className="card" style={{ padding: 28, display: "flex", flexDirection: "column", gap: 14 }}>
              <h2 className="serif" style={{ margin: 0, fontSize: 24 }}>
                Focus on next
              </h2>
              <ol style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 8 }}>
                {focus.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ol>
            </section>
          )}
          {bySkill.length > 0 && (
            <section className="card" style={{ padding: 28, display: "flex", flexDirection: "column", gap: 14 }}>
              <h2 className="serif" style={{ margin: 0, fontSize: 24 }}>
                By skill
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {bySkill.map((s) => (
                  <div key={s.id} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <span style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 15 }}>
                      <span>{s.skill}</span>
                      <span className="mono faint" style={{ whiteSpace: "nowrap" }}>
                        {s.avg.toFixed(1)} / 5
                      </span>
                    </span>
                    <span className="progress">
                      <span style={{ width: `${(s.avg / 5) * 100}%` }} />
                    </span>
                  </div>
                ))}
              </div>
              <p className="faint" style={{ margin: 0, fontSize: 14 }}>
                Saved to your prep brief, so each skill shows how your practice is going.
              </p>
            </section>
          )}
          {stars.length > 0 && (
            <section className="card" style={{ padding: 28, display: "flex", flexDirection: "column", gap: 14 }}>
              <h2 className="serif" style={{ margin: 0, fontSize: 24 }}>
                Stories, by STAR part
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {STAR_KEYS.map((key) => {
                  const strong = stars.filter((s) => s[key].level === "strong").length;
                  return (
                    <div key={key} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      <span style={{ display: "flex", justifyContent: "space-between", fontSize: 15 }}>
                        <span style={{ textTransform: "capitalize" }}>{key}</span>
                        <span className="mono faint">
                          strong in {strong} of {stars.length}
                        </span>
                      </span>
                      <span className="progress">
                        <span style={{ width: `${(strong / stars.length) * 100}%` }} />
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
          {rubrics.length > 0 && (
            <section className="card" style={{ padding: 28, display: "flex", flexDirection: "column", gap: 14 }}>
              <h2 className="serif" style={{ margin: 0, fontSize: 24 }}>
                Technical, by criterion
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {CRITERIA.map(([key, label]) => {
                  const scores = rubrics.filter((r) => r.criterion === key).map((r) => r.score);
                  if (!scores.length) return null;
                  const avg = mean(scores);
                  return (
                    <div key={key} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      <span style={{ display: "flex", justifyContent: "space-between", fontSize: 15 }}>
                        <span>{label}</span>
                        <span className="mono faint">{avg.toFixed(1)} / 5</span>
                      </span>
                      <span className="progress">
                        <span style={{ width: `${(avg / 5) * 100}%` }} />
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      <section className="card" style={{ padding: "8px 28px" }} aria-label="Every question">
        <ol style={{ margin: 0, padding: 0, listStyle: "none" }}>
          {records.map(({ q, i, record }) => (
            <li
              key={i}
              style={{
                display: "flex",
                gap: 20,
                alignItems: "start",
                justifyContent: "space-between",
                padding: "20px 0",
                borderTop: i ? "1px solid var(--line)" : undefined,
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0, flex: "1 1 360px" }}>
                <span className="label">
                  Question {i + 1}, {q.type}
                  {q.requirementId && skills[q.requirementId] ? ` · ${skills[q.requirementId]}` : ""}
                </span>
                <span className="serif" style={{ fontSize: 19, lineHeight: 1.35 }}>
                  {q.question}
                </span>
                {record && <span className="muted" style={{ fontSize: 15 }}>{record.feedback.summary}</span>}
              </div>
              {record ? (
                <span className="mono" style={{ fontSize: 24, fontWeight: 500 }}>
                  {record.feedback.overallScore}
                  <span className="faint" style={{ fontSize: 15 }}> / 5</span>
                </span>
              ) : (
                <span className="chip">Not answered</span>
              )}
            </li>
          ))}
        </ol>
      </section>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          {answered.length ? (
            <>
              {onBrief && (
                <button className="btn" type="button" onClick={onBrief}>
                  Back to your prep brief
                </button>
              )}
              <button className={onBrief ? "btn btn-ghost" : "btn"} type="button" onClick={onRestart}>
                Practise another interview
              </button>
              <button className="btn btn-ghost" type="button" onClick={onBack}>
                Back to the answers
              </button>
            </>
          ) : (
            <>
              <button className="btn" type="button" onClick={onBack}>
                Back to the answers
              </button>
              <button className="btn btn-ghost" type="button" onClick={onRestart}>
                Practise another interview
              </button>
            </>
          )}
        </div>
        <span className="faint mono" style={{ fontSize: 14 }}>
          Session cost {usd(session.costUsd)} on gpt-6-luna
        </span>
      </div>
    </main>
  );
}
