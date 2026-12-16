# Decisions

Each memo below holds evidence and a recommendation. All recommendations were accepted on 2026-11-24 and are recorded in ADR 0007 (Answer Feedback) and ADR 0008 (A2UI).

| Decision point | Memo | Decision |
|---|---|---|
| Golden set labels | `evals/golden/answers.json` | Reviewed by a human on 2026-11-25; all 30 labels kept |
| Prompting technique for Answer Feedback | [feedback-evals.md](feedback-evals.md) | Persona |
| Model for Answer Feedback | [feedback-evals.md](feedback-evals.md) | gpt-6-luna |
| Reasoning effort (temperature is not supported by any of the three models) | [feedback-evals.md](feedback-evals.md) | Minimal |
| Verbosity for concise vs detailed feedback | [feedback-evals.md](feedback-evals.md) | Test it, then pick concise and detailed settings |
| How to treat injected instructions in an answer | [feedback-evals.md](feedback-evals.md) | Score on merits and flag it to the Candidate |
| Structured output method | [feedback-evals.md](feedback-evals.md) | Strict JSON schema |
| Judge model | [feedback-evals.md](feedback-evals.md) | Sonnet, spot-checked by you |
| A2UI per surface, Express or direct JSON, catalog | [a2ui-spike.md](a2ui-spike.md) | Express, custom catalog; A2UI for Answer Input only (ADR 0008) |
| Which question types each Interviewer Persona asks | GLOSSARY.md | Technical asks mostly technical plus one behavioural; HR asks behavioural and motivation |
| Gap Lab: judging the CV against the role in one call or two | [gap-lab-extraction.md](gap-lab-extraction.md) | **Open.** Recommended: one call (shipped as the default) |
| Gap Lab golden labels | `evals/golden/briefs.json` | **Open.** Drafted by Claude, waiting for your review |
| Visual design | [loaded screens](https://claude.ai/artifact/CCgdgaAF9nHJMUbGQzaM4x), sources in `design/mockups/` | Approved, with the rename to loaded, the stacked-layers mark and a typing headline |

Spend on the night of 2026-11-23: $2.01 logged in `evals/results/ledger.jsonl`. Key balance afterwards: $7.87.
