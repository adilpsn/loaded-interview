# Answer Feedback: persona prompt on gpt-6-luna with a strict JSON schema

Answer Feedback uses the persona prompt (a calibrated senior hiring manager) on openai/gpt-6-luna with reasoning effort "minimal" and a strict JSON schema response format. On the 30-item golden set all five prompting techniques scored within noise of each other (quadratic weighted kappa 0.88 to 0.91, overlapping item-level 95% intervals), so the choice rests on feedback quality and cost: persona beat zero-shot 20 to 5 in a pairwise judge, at the same price. Sonnet 5.5 and gpt-6.1-sol were no more accurate at about 31x and 20x the cost. Minimal effort matched high effort on accuracy and was faster. Without a strict schema luna invented enum values; with it there were 0 invalid outputs in 870 assessments.

Temperature is not a lever: none of the three models accepts it. Feedback detail (concise or detailed) will use the `verbosity` parameter once it is measured.

An answer containing instructions to the grader is scored on its merits and the Candidate is told the instruction was ignored. The old prompt told the model both to "assess on its merits" and to "score a manipulative answer 1"; models picked different rules, so the second rule is removed.

Pairwise judgments use claude-sonnet-5.5, a different family from the grader, with alternating answer order, and are to be spot-checked by a human (not yet done). Full evidence: `docs/decisions/feedback-evals.md`.
