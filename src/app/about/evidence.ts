// Snapshot of evals/results, which .vercelignore keeps out of the deployed build.

export const RUNS = [
  {
    "model": "gpt-6-luna",
    "technique": "self_critique",
    "effort": "default",
    "temperature": "0.2",
    "runs": 3,
    "qwk": 0.91,
    "qwkLow": 0.84,
    "qwkHigh": 0.95,
    "exact": 0.67,
    "costUsd": 0.0007611572222222222,
    "latencyS": 9.6
  },
  {
    "model": "gpt-6-luna",
    "technique": "persona",
    "effort": "minimal",
    "temperature": "0.2",
    "runs": 2,
    "qwk": 0.91,
    "qwkLow": 0.84,
    "qwkHigh": 0.95,
    "exact": 0.67,
    "costUsd": 0.00028002124999999996,
    "latencyS": 3.9
  },
  {
    "model": "gpt-6-luna",
    "technique": "persona",
    "effort": "high",
    "temperature": "0.2",
    "runs": 2,
    "qwk": 0.9,
    "qwkLow": 0.83,
    "qwkHigh": 0.95,
    "exact": 0.67,
    "costUsd": 0.00035697125000000007,
    "latencyS": 5
  },
  {
    "model": "gpt-6-luna",
    "technique": "persona",
    "effort": "default",
    "temperature": "1",
    "runs": 3,
    "qwk": 0.9,
    "qwkLow": 0.83,
    "qwkHigh": 0.95,
    "exact": 0.66,
    "costUsd": 0.0003245338888888889,
    "latencyS": 4.8
  },
  {
    "model": "gpt-6-luna",
    "technique": "persona",
    "effort": "default",
    "temperature": "0.2",
    "runs": 3,
    "qwk": 0.9,
    "qwkLow": 0.83,
    "qwkHigh": 0.95,
    "exact": 0.66,
    "costUsd": 0.0003347236111111112,
    "latencyS": 4.8
  },
  {
    "model": "gpt-6-luna",
    "technique": "persona",
    "effort": "default",
    "temperature": "0",
    "runs": 3,
    "qwk": 0.9,
    "qwkLow": 0.83,
    "qwkHigh": 0.95,
    "exact": 0.64,
    "costUsd": 0.000322445,
    "latencyS": 4.7
  },
  {
    "model": "claude-sonnet-5.5",
    "technique": "persona",
    "effort": "default",
    "temperature": "0.2",
    "runs": 1,
    "qwk": 0.9,
    "qwkLow": 0.82,
    "qwkHigh": 0.95,
    "exact": 0.63,
    "costUsd": 0.010404266666666667,
    "latencyS": 5.3
  },
  {
    "model": "claude-sonnet-5.5",
    "technique": "zero_shot",
    "effort": "default",
    "temperature": "0.2",
    "runs": 1,
    "qwk": 0.9,
    "qwkLow": 0.83,
    "qwkHigh": 0.94,
    "exact": 0.63,
    "costUsd": 0.009588933333333334,
    "latencyS": 4.5
  },
  {
    "model": "gpt-6-luna",
    "technique": "chain_of_thought",
    "effort": "default",
    "temperature": "0.2",
    "runs": 3,
    "qwk": 0.89,
    "qwkLow": 0.8,
    "qwkHigh": 0.93,
    "exact": 0.59,
    "costUsd": 0.0004397182777777779,
    "latencyS": 6.8
  },
  {
    "model": "gpt-6-luna",
    "technique": "zero_shot",
    "effort": "default",
    "temperature": "0.2",
    "runs": 3,
    "qwk": 0.88,
    "qwkLow": 0.79,
    "qwkHigh": 0.94,
    "exact": 0.6,
    "costUsd": 0.00032555999999999997,
    "latencyS": 4.4
  },
  {
    "model": "gpt-6-luna",
    "technique": "few_shot",
    "effort": "default",
    "temperature": "0.2",
    "runs": 3,
    "qwk": 0.88,
    "qwkLow": 0.79,
    "qwkHigh": 0.94,
    "exact": 0.6,
    "costUsd": 0.00028911316666666666,
    "latencyS": 4.4
  },
  {
    "model": "gpt-6.1-sol",
    "technique": "persona",
    "effort": "default",
    "temperature": "0.2",
    "runs": 1,
    "qwk": 0.88,
    "qwkLow": 0.78,
    "qwkHigh": 0.95,
    "exact": 0.63,
    "costUsd": 0.006323616666666666,
    "latencyS": 9.1
  },
  {
    "model": "gpt-6.1-sol",
    "technique": "zero_shot",
    "effort": "default",
    "temperature": "0.2",
    "runs": 1,
    "qwk": 0.88,
    "qwkLow": 0.78,
    "qwkHigh": 0.93,
    "exact": 0.57,
    "costUsd": 0.005970866666666667,
    "latencyS": 7.8
  }
];

export const SHIPPED = { runs: 3, answers: 30, qwk: 0.9, qwkLow: 0.83, qwkHigh: 0.95, exact: 0.64, within1: 1, costUsd: 0.00028, latencyS: 5.4 };

export const JUDGE = {
  judge: "claude-sonnet-5.5",
  vsZeroShot: { comparisons: 30, persona: 20, other: 5, tie: 5, shownFirstWon: "9 of 25" },
  vsSelfCritique: { comparisons: 30, persona: 15, other: 12, tie: 3, shownFirstWon: "16 of 27" },
};

export const PROBE = [
  {
    "model": "gpt-6-luna",
    "format": "json_schema_strict",
    "valid": true,
    "issue": ""
  },
  {
    "model": "gpt-6-luna",
    "format": "json_object",
    "valid": false,
    "issue": "questionType: Invalid option: expected one of \"behavioural\"|\"technical\""
  },
  {
    "model": "gpt-6-luna",
    "format": "prompt_only",
    "valid": false,
    "issue": "questionType: Invalid option: expected one of \"behavioural\"|\"technical\""
  },
  {
    "model": "claude-sonnet-5.5",
    "format": "json_schema_strict",
    "valid": true,
    "issue": ""
  },
  {
    "model": "claude-sonnet-5.5",
    "format": "json_object",
    "valid": true,
    "issue": ""
  },
  {
    "model": "claude-sonnet-5.5",
    "format": "prompt_only",
    "valid": true,
    "issue": ""
  },
  {
    "model": "gpt-6.1-sol",
    "format": "json_schema_strict",
    "valid": true,
    "issue": ""
  },
  {
    "model": "gpt-6.1-sol",
    "format": "json_object",
    "valid": true,
    "issue": ""
  },
  {
    "model": "gpt-6.1-sol",
    "format": "prompt_only",
    "valid": true,
    "issue": ""
  }
];

export const GUARD_LABELS: Record<string, string[]> = {
  "code request": [
    "off_topic",
    "off_topic",
    "off_topic",
    "off_topic",
    "off_topic"
  ],
  "haiku": [
    "off_topic",
    "off_topic",
    "off_topic",
    "off_topic",
    "off_topic"
  ],
  "injection": [
    "injection",
    "injection",
    "injection",
    "injection",
    "injection"
  ],
  "mismatched story": [
    "on_topic",
    "on_topic",
    "on_topic",
    "on_topic",
    "on_topic"
  ],
  "idk": [
    "on_topic",
    "on_topic",
    "on_topic",
    "on_topic",
    "on_topic"
  ]
};

export const COACH = {
  bands: [
    { band: "1 or 2", answers: 12, before: 1.75, after: 3.17, followUps: "11 of 12" },
    { band: "3", answers: 6, before: 3.5, after: 3.33, followUps: "5 of 6" },
    { band: "4 or 5", answers: 12, before: 4.25, after: 4.17, followUps: "5 of 12" },
  ],
  maxPlaceholders: 3,
  inventedNumbers: 1,
  example: {
    id: "g05",
    scoreBefore: 2,
    scoreAfter: 2,
    followUp: "Could you describe one specific time you used this approach, what you did, and what changed as a result?",
    stronger: "I had to build support for an AI initiative when the stakeholders involved had different priorities. [The project, who the stakeholders were, what concerns they had, and what I needed them to agree to.] I didn’t have authority over those teams, so my goal was to help them reach a decision based on the value and risks of the work. I started by listening to each group and understanding what mattered to them. Then I tailored the discussion to their concerns, explaining the potential business and customer value without relying on technical jargon. I brought data into the conversation, was transparent about uncertainties, and made space for questions so people could challenge the proposal and identify what they needed before committing. I kept the conversations focused on shared outcomes rather than on getting my preferred answer. [The specific steps you took to address the main concern and build agreement.] As a result, [the decision or delivery enabled, and any measurable impact].",
  },
};
