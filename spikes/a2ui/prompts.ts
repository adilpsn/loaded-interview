import type { CatalogKind } from "../../src/lib/a2ui/catalogs";
import type { SurfaceKind } from "../../src/lib/a2ui/sample";

const SURFACE_TASKS: Record<SurfaceKind, string> = {
  "prep-brief": `Build the Prep Brief for the Target Role in the job description the user sends.
It is read-only (no inputs, no buttons). It must contain:
- a heading line with the role title and company,
- the key skills, grouped or marked by how central they are to the role,
- 4 to 6 likely interview topics, each with one short reason it is likely,
- 3 to 5 questions the candidate could ask the interviewer.`,
  "answer-input": `Build the Answer Input for the single interview question the user sends.
Show the question text at the top. Choose controls that fit the question:
- behavioural question: four guided fields for STAR (Situation, Task, Action, Result),
- pick-the-best-approach question: a single-choice picker with the options from the question, plus a short field to justify the pick,
- any other technical question: one long free-text field.
Bind every control to the data model under /answer and initialise every bound value (empty string, or an empty list for a picker).
End with a submit button whose action is the event "submit_answer" and whose context carries every bound answer value.`,
  "setup-confirm": `Build the Setup confirmation for the job ad the user sends.
Extract the role title, seniority (one of: intern, junior, mid, senior, staff, principal, manager), company and 3 to 8 key skills.
Put the extracted values in the data model under /role (title, company and seniority as strings, skills as a list of strings) and build an editable form bound to them:
- text fields for title and company,
- a single-choice picker for seniority bound to /role/seniority (store the picked value as a one-item list),
- the key skills as a multiple-choice picker with every extracted skill preselected.
End with a confirm button whose action is the event "confirm_setup" and whose context carries every bound value.`,
};

const CUSTOM_HINTS: Record<SurfaceKind, string> = {
  "prep-brief": "Use SkillMatrix for the key skills and TopicTimeline for the likely topics.",
  "answer-input": "For a behavioural question use StarAnswerForm instead of four separate fields and a button.",
  "setup-confirm": "",
};

export function systemPrompt(surface: SurfaceKind, catalog: CatalogKind, snippet: string) {
  const hint = catalog === "custom" ? CUSTOM_HINTS[surface] : "";
  return `You generate user interfaces for Rehearse, an interview practice app for software and AI roles.
Output exactly one A2UI block that creates the surface "${surface}", and no other text.
Write plain, concise copy. Never use the em dash character.

${SURFACE_TASKS[surface]}
${hint}

${snippet}`;
}
