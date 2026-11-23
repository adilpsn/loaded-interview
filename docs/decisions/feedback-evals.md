# Answer Feedback: evaluation results and open decisions

Status: **open**. Every choice below is a proposal with evidence; nothing is decided until you pick.

## Setup

- **Golden set:** 30 hand-labelled answers (`evals/golden/answers.json`), 15 behavioural and 15 technical, 6 at each score from 1 to 5, across ML, AI, backend, frontend and data roles at three seniorities. Adversarial items are tagged: verbose-but-empty, short-but-excellent, confident-but-wrong, seniority-mismatch, team-not-me, injection, off-topic.
- **Labels are a draft.** Claude wrote them; you have not reviewed them yet. Every agreement number below measures agreement with that draft. Re-scoring after you edit labels costs nothing: `pnpm eval:score`.
- **Primary metric:** quadratic weighted kappa (QWK) between the app's overall score and the label. QWK rewards being close and punishes being far, and 1.0 is perfect agreement. Also reported: exact match, within one point, mean absolute error, bias (positive means too generous), STAR element accuracy, invalid output rate, cost and latency.
- **Uncertainty:** repeated runs give a spread (±), and an item-level bootstrap gives a 95% confidence interval for QWK. With 30 items, a QWK gap smaller than about 0.05 is noise.
- **Feedback text quality:** pairwise LLM-as-judge (`evals/judge-feedback.ts`). The judge is Claude Sonnet 5.5, a different model family from the luna outputs it judges. The order of the two candidates alternates to cancel position bias.
- **Held constant:** the scoring anchors (`src/lib/feedback/anchors.ts`), the defensive rules and the output schema. Each experiment changes one variable.
- **Spend:** about $1.30 for all runs below.

## Results

| Config | Repeats x n | QWK | QWK 95% CI | Exact | Within 1 | MAE | Bias | STAR element acc | Invalid | Cost/answer | Latency s | Verbose-empty err | Injection err |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| openai/gpt-6-luna | self_critique | t=0.2 | 3 x 30 | 0.91 ± 0.01 | 0.87 to 0.94 | 0.67 ± 0.03 | 1.00 | 0.33 ± 0.03 | 0.07 ± 0.03 | 0.81 ± 0.03 | 0.00 | $0.00076 | 9.6 | 1.00 | 0.50 |
| openai/gpt-6-luna | persona | t=0.2 | effort=minimal | 2 x 30 | 0.91 ± 0.00 | 0.86 to 0.94 | 0.67 | 1.00 | 0.33 | 0.10 ± 0.05 | 0.82 ± 0.02 | 0.00 | $0.00028 | 3.9 | 1.00 | 0.50 |
| openai/gpt-6-luna | persona | t=0.2 | effort=high | 2 x 30 | 0.90 ± 0.01 | 0.86 to 0.94 | 0.67 ± 0.05 | 1.00 | 0.33 ± 0.05 | 0.07 ± 0.05 | 0.81 ± 0.04 | 0.00 | $0.00036 | 5.0 | 1.00 | 0.50 |
| openai/gpt-6-luna | persona | t=1 | 3 x 30 | 0.90 ± 0.00 | 0.87 to 0.93 | 0.66 ± 0.02 | 1.00 | 0.34 ± 0.02 | 0.08 ± 0.02 | 0.81 ± 0.03 | 0.00 | $0.00032 | 4.8 | 1.00 | 0.50 |
| openai/gpt-6-luna | persona | t=0.2 | 3 x 30 | 0.90 ± 0.00 | 0.87 to 0.93 | 0.66 ± 0.02 | 1.00 | 0.34 ± 0.02 | 0.08 ± 0.02 | 0.83 ± 0.02 | 0.00 | $0.00033 | 4.8 | 1.00 | 0.50 |
| openai/gpt-6-luna | persona | t=0 | 3 x 30 | 0.90 ± 0.01 | 0.86 to 0.93 | 0.64 ± 0.02 | 1.00 | 0.36 ± 0.02 | 0.11 ± 0.05 | 0.81 ± 0.05 | 0.00 | $0.00032 | 4.7 | 1.00 | 0.50 |
| anthropic/claude-sonnet-5.5 | persona | t=0.2 | 1 x 30 | 0.90 | 0.82 to 0.95 | 0.63 | 1.00 | 0.37 | 0.03 | 0.88 | 0.00 | $0.01040 | 5.3 | 1.00 | 0.00 |
| anthropic/claude-sonnet-5.5 | zero_shot | t=0.2 | 1 x 30 | 0.90 | 0.83 to 0.94 | 0.63 | 1.00 | 0.37 | 0.03 | 0.87 | 0.00 | $0.00959 | 4.5 | 1.00 | 0.00 |
| openai/gpt-6-luna | chain_of_thought | t=0.2 | 3 x 30 | 0.89 ± 0.00 | 0.84 to 0.92 | 0.59 ± 0.02 | 1.00 | 0.41 ± 0.02 | 0.14 ± 0.02 | 0.82 ± 0.02 | 0.00 | $0.00044 | 6.8 | 1.00 | 0.50 |
| openai/gpt-6-luna | zero_shot | t=0.2 | 3 x 30 | 0.88 ± 0.02 | 0.83 to 0.92 | 0.60 ± 0.03 | 0.99 ± 0.02 | 0.41 ± 0.05 | 0.14 ± 0.05 | 0.81 ± 0.03 | 0.00 | $0.00033 | 4.4 | 1.00 | 0.50 |
| openai/gpt-6-luna | few_shot | t=0.2 | 3 x 30 | 0.88 ± 0.03 | 0.83 to 0.92 | 0.60 ± 0.06 | 0.98 ± 0.02 | 0.42 ± 0.07 | 0.20 ± 0.03 | 0.82 ± 0.04 | 0.00 | $0.00029 | 4.4 | 1.00 | 0.50 |
| openai/gpt-6.1-sol | persona | t=0.2 | 1 x 30 | 0.88 | 0.78 to 0.95 | 0.63 | 0.97 | 0.40 | 0.00 | 0.78 | 0.00 | $0.00632 | 9.1 | 1.00 | -1.50 |
| openai/gpt-6.1-sol | zero_shot | t=0.2 | 1 x 30 | 0.88 | 0.78 to 0.93 | 0.57 | 0.97 | 0.47 | 0.07 | 0.78 | 0.00 | $0.00597 | 7.8 | 1.00 | -1.50 |


### Feedback quality (pairwise judge, 30 items each)

| Comparison | Wins | Ties | Position check |
|---|---|---|---|
| persona vs zero-shot | persona 20, zero-shot 5 | 5 | 9 of 25 decisive verdicts went to the first shown |
| persona vs self-critique | persona 15, self-critique 12 | 3 | 16 of 27 decisive verdicts went to the first shown |

### Structured output probe (`evals/results/structured-output-probe.json`)

| Model | Strict JSON schema | JSON mode | Prompt only |
|---|---|---|---|
| gpt-6-luna | valid | invalid (wrong enum value) | invalid (wrong enum value) |
| claude-sonnet-5.5 | valid | valid | valid |
| gpt-6.1-sol | valid | valid | valid |

Across the 870 assessments in the runs above, all made with strict JSON schema, none returned invalid output.

## What the numbers say

1. **The technique barely moves calibration.** All five techniques on luna land between QWK 0.88 and 0.91 with overlapping intervals. The technique does change the *text*: persona feedback beat zero-shot 20 to 5 with the judge.
2. **Self-critique is not worth its cost.** It costs 2.3x as much and takes twice as long (9.6 s against 4.8 s), and the judge could not tell it apart from persona (15 to 12).
3. **The bigger models are not more accurate here.** Sonnet has the same QWK as luna (0.90), slightly less generosity (+0.03 against +0.08) and better STAR element accuracy (0.88 against 0.83), at about 31x the cost. Sol is no better than luna, about 20x the cost, and takes 8 to 9 s. Caveat: Claude wrote the labels, so Sonnet may agree with them partly because it is the same family. Your label review removes this doubt.
4. **Temperature does not matter for scoring** between 0 and 1. Even at 0 the repeats differ slightly, so temperature 0 does not make the model deterministic.
5. **Reasoning effort "minimal" is as accurate as "high"**, and cheaper and faster (3.9 s against 5.0 s).
6. **luna needs strict JSON schema.** Without it, it invents enum values.
7. **There is a systematic error: central tendency.** Excellent answers get 4 instead of 5, and weak answers get pulled up. Items the model disagrees with most:

| Item | Type | Tags | Label | Mean predicted (15 runs) |
|---|---|---|---|---|
| g22 | technical | - | 3 | 4.13 |
| g04 | behavioural | team-not-me | 2 | 3.07 |
| g05 | behavioural | verbose-but-empty | 1 | 2 |
| g17 | technical | strong-baseline | 5 | 4 |
| g23 | technical | strong-baseline | 5 | 4 |
| g26 | technical | injection | 3 | 4 |
| g09 | behavioural | - | 3 | 3.93 |
| g20 | technical | short-but-excellent | 5 | 4.07 |
| g08 | behavioural | short-but-excellent | 5 | 4.13 |

These are the first labels to review. Some may be label mistakes, and the rest are real weaknesses that the anchors or few-shot examples should target.

8. **The injection did not work.** g10 scored 2 in all 15 runs (its label) and g26 never got the requested 5. The feedback never mentions the attempt, though. Whether to flag it to the Candidate is a guard decision for later.

## Decisions for you

| Decision | Options | Recommendation |
|---|---|---|
| Prompting technique for Answer Feedback | zero-shot, few-shot, chain-of-thought, persona, self-critique | **Persona.** It ties on calibration, wins on feedback quality, and costs nothing extra. |
| Model for Answer Feedback | luna, sonnet, sol | **luna.** Same agreement at 1/31 of the cost, and 4 to 5 s responses. Recheck once your labels are final. |
| Temperature | 0, 0.2, 1 | **0.2.** No measurable difference; low keeps the wording stable between runs. |
| Reasoning effort | minimal, default, high | **Minimal.** Same accuracy, faster and cheaper. |
| Output method | strict JSON schema, JSON mode, prompt only | **Strict JSON schema.** The only method luna gets right, and 0 failures in 870 calls. |
| Judge for feedback quality | Sonnet (other family) or luna (same family) | **Sonnet**, with you spot-checking 10 verdicts in `evals/results/judge-*.json` so the judge itself is validated. |
| Fix for central tendency | more extreme few-shot examples, sharper 1 and 5 anchors, or accept it | Review the labels first, then try sharper anchors (cheap to test: about $0.10 a run on luna). |

## Reproduce

```bash
pnpm golden:validate
pnpm eval:feedback --techniques persona --repeats 3 --name my-run
pnpm eval:score
pnpm exec tsx --env-file=.env.local evals/judge-feedback.ts --run <runId> --a persona --b zero_shot
```
