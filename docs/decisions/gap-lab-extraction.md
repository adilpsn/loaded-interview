# Gap Lab: how to judge a CV against the role

Status: **open, for you to choose**. The code ships the recommendation (`EXTRACTION_STRATEGY = "single"` in `src/lib/brief/analyse.ts`) so the feature works end to end, and the other option is one constant away.

## The question

The Prep Brief lists what the role tests and, when there is a CV, says for each skill whether the CV shows it (shown), shows something related (partial) or doesn't show it (not shown), with quotes from the CV as evidence. Goal 2 says every claim must be earned.

## Options

**A. One call (single).** One prompt reads the job ad and the CV and returns the brief with a verdict, quotes and a note for each skill.
- For: the model sees the whole role while judging the CV, which helps it credit work described in different words. One call.
- Against: the role analysis and the judgement share one output, so a CV could in principle colour the role summary (the prompt now forbids mentioning the candidate there).

**B. Two steps (two_step).** Call 1 reads the job ad alone and lists the skills. Call 2 judges the CV against that numbered list.
- For: the role analysis never sees the CV; each step is simpler to test on its own.
- Against: the matching call sees only a short line per skill, and in practice it judged too strictly.

Both run every quote through the same check in code (`src/lib/brief/evidence.ts`): a quote must appear in the CV after whitespace, bullets, quote marks and line-break hyphenation are normalised. A "shown" or "partial" verdict with no surviving quote becomes "not shown".

## Test

`pnpm eval:brief` ran both options 3 times over 8 synthetic CV and job pairs (42 labelled skills, `evals/golden/briefs.json`), on gpt-6-luna with minimal reasoning effort. An alignment call maps each skill the model listed to a labelled one. Results: `evals/results/brief-check.json`.

| | One call | Two steps |
|---|---|---|
| Labelled skills the brief found | 118/126 | 109/126 |
| Verdict agrees with the label | 99/118 | 79/109 |
| Quadratic weighted kappa | 0.857 | 0.77 |
| Claim not earned (label not shown, brief says partial or shown) | 1/18 | 0/18 |
| Partial called shown | 3/34 | 0/29 |
| Missed evidence (label shown or partial, brief says not shown) | 4/100 | 6/91 |
| Quotes not found in the CV | 0/128 | 0/125 |
| Mean cost per brief | $0.00062 | $0.00063 |
| Mean latency | 6.7 s | 6.9 s |

Where they disagree with the labels:
- Two steps marked clearly shown skills as partial 24 times, for example "Rebuilt checkout in React and TypeScript" against "React and TypeScript across a large product". It is cautious to the point of being wrong.
- One call marked shown skills as partial 11 times, partial skills as not shown 4 times, partial as shown 3 times (all three: a thesis presentation counted as communication, which the label calls partial) and one not-shown skill as partial (SQL for a UX designer, once in three runs).
- No quote was invented in 253, so the quote check never had to step in on this set. It still guards against the failure, and its unit tests cover PDF-style line breaks.

## Recommendation

**One call.** It agrees with the labels more often (kappa 0.857 against 0.77), misses less evidence, and costs and takes the same. Its one unearned claim in 18 is a "partial", never a "shown", and comes with a quote the Candidate can read and judge.

## Before this is final

- **The labels are drafts.** I wrote the 42 labels; they are marked `"reviewed": false` like the first golden set was. Please review them (the rule I applied: a skill only named in a skills list, with no work that used it, is partial).
- **Eight pairs is small.** The gap between the options is large enough to act on, but the exact rates will move with more pairs.

## Related check: honest answers about a gap

Practising a skill the CV doesn't show includes one question asking about it directly, so the Candidate can practise an honest "I haven't done that" answer. `pnpm eval:own-it` checked that the shipped grader scores such answers fairly: 7 handwritten answers, 3 runs each, 21 of 21 inside the expected band. Strong honest answers scored 4, a flat "No" scored 2, a bluff 2, and "I'm a fast learner" 1 or 2. Results: `evals/results/own-it-check.json`.

## Related check: practice questions test their skill, and honest answers score fairly on the shipped path

`pnpm eval:plan` built a brief for each of the 8 golden pairs, planned a full 5-question interview from it and a practice set for the first skill the CV doesn't show, then had a model judge each question (`evals/results/plan-check.json`, one run).
- Full interviews: 40 of 40 questions tagged, and 40 of 40 judged to test the skill they were tagged with.
- Practice sets: 21 of 21 questions test their skill; 7 of 7 sets include a direct question about the Candidate's experience.
- Those direct questions come out as behavioural, so the grader scores them on STAR. A strong honest answer (written by a model from the CV, no invented facts) scored 3 or 4 in all 7; a one-line "I haven't done that" scored 1 or 2.
- The first version of this check found a problem: for a behavioural skill the CV doesn't show (mentoring, handling conflict), "own the gap" is the wrong coaching, and honest answers with no story scored 2. Practice sets for such skills now ask for a smaller or less formal example from any context instead, which is what an interviewer wants to hear.
