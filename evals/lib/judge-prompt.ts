export const JUDGE_PROMPT = `You compare two pieces of feedback on the same interview answer and decide which would help the candidate more in their next interview.
Judge only the feedback text, not the numeric scores. Prefer feedback that:
1. is specific to this answer (refers to what the candidate actually said),
2. is actionable (says exactly what to change),
3. is faithful (claims nothing about the answer that is not in it),
4. is concise.
Length alone is not a reason to prefer one. The order in which they are shown means nothing.
Reason in at most 80 words first, then give the winner: "first", "second" or "tie".`;
