export const OVERALL_SCORE_ANCHORS = {
  1: "Does not answer the question, is off-topic, or contains an error that would fail the interview.",
  2: "Addresses the question but has major gaps: key STAR parts missing, or significant technical errors or superficiality.",
  3: "Adequate: answers the question correctly but generically, with limited specifics or depth.",
  4: "Strong: specific, well structured and correct, with some depth; only minor gaps.",
  5: "Excellent: specific and owned by the candidate, results quantified or technical reasoning deep with trade-offs, pitched right for the seniority.",
} as const;

export const STAR_LEVEL_ANCHORS = {
  missing: "The element is absent.",
  weak: "The element is present but vague, generic, or attributed to the team rather than the candidate.",
  strong: "The element is specific and concrete; for Result, the outcome is stated and ideally quantified.",
} as const;

export const RUBRIC_CRITERIA = {
  correctness: "Technical statements are accurate.",
  depth: "Goes beyond definitions: mechanisms, trade-offs, edge cases.",
  clarity: "Structured and easy to follow.",
  role_relevance: "Connects the answer to the Target Role and its seniority.",
} as const;

export const SENIORITY_NOTE =
  "Judge every answer relative to the stated seniority: a junior answer is not penalised for lacking architecture-level trade-offs, a senior answer is.";
