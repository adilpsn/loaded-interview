# Open decisions

Each memo below holds evidence and a recommendation. Nothing in it is decided until you choose; accepted choices become ADRs in `docs/adr/`.

| Decision point | Memo | Recommendation |
|---|---|---|
| Golden set labels (review first: every number depends on them) | `evals/golden/answers.json`, items listed in [feedback-evals.md](feedback-evals.md) | Review g22, g04, g05, g17, g23, g26, g09, g20, g08 first |
| Prompting technique for Answer Feedback | [feedback-evals.md](feedback-evals.md) | Persona |
| Model for Answer Feedback | [feedback-evals.md](feedback-evals.md) | gpt-6-luna |
| Temperature and reasoning effort | [feedback-evals.md](feedback-evals.md) | 0.2, minimal |
| Structured output method | [feedback-evals.md](feedback-evals.md) | Strict JSON schema |
| Judge model | [feedback-evals.md](feedback-evals.md) | Sonnet, spot-checked by you |
| A2UI per surface, Express or direct JSON, catalog | [a2ui-spike.md](a2ui-spike.md) | Express, custom catalog; A2UI for Answer Input; Prep Brief either way |
| Visual design | [Rehearse screens](https://claude.ai/artifact/CCgdgaAF9nHJMUbGQzaM4x), sources in `design/mockups/` | Approve or comment on the canvas |

Spend on the night of 2026-11-23: $2.01 logged in `evals/results/ledger.jsonl`. Key balance afterwards: $7.87.
