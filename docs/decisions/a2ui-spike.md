# A2UI feasibility spike

Status: findings for a decision. Nothing here is decided yet.

Context: [ADR 0006](../adr/0006-a2ui-only-where-layout-varies.md) says the Prep Brief, the Answer Input and the Setup confirmation use A2UI, but only if each surface passes a spike measuring how often the model produces valid output that renders. This is that spike, time-boxed to about 90 minutes.

## Setup

- Packages: `@a2ui/react` 0.16.1, `@a2ui/web_core` 0.16.1 and `@a2ui/agent` 0.2.1 (protocol v1.0), with React 19.3 and Next.js 16.4.
- Agent side (`spikes/a2ui/generate.ts`):
  - `A2uiGenerator` builds the prompt snippet for the catalog, and `parseResponse` checks the reply.
  - Only the snippet differs between formats. The task prompt (`spikes/a2ui/prompts.ts`) is the same for Express and for direct JSON.
  - Model settings: reasoning effort low, max 8000 tokens, no temperature, concurrency 2.
  - Every call went through `budgetedClient("a2ui-spike")`.
- Catalogs (`src/lib/a2ui/catalogs.ts`):
  - **Basic**: the v1.0 basic catalog without media and modal components. It keeps 13 components: Text, Icon, Row, Column, List, Card, Tabs, Divider, Button, TextField, CheckBox, ChoicePicker and Slider.
  - **Custom**: basic plus three stub components, SkillMatrix, TopicTimeline and StarAnswerForm. Their APIs are Zod schemas and their React implementations are in `src/lib/a2ui/renderer-catalogs.tsx`.
- Inputs (`spikes/a2ui/inputs.ts`):
  - Prep Brief: 4 job descriptions.
  - Answer Input: 4 questions, of which 2 are behavioural, 1 is pick-the-best-approach and 1 is technical free text.
  - Setup: 4 job ads, from intern to engineering manager.
  - Repeats: Express basic and direct JSON with the id rule ran 3 times per input (r1 to r3). The custom catalog ran twice (n=8 per surface). The first direct JSON run (no id rule) and Sonnet ran once. Sonnet used 6 inputs at concurrency 1.
- Browser check (`spikes/a2ui/verify.ts`):
  - Playwright against `pnpm dev` opens `/spike/a2ui?id=...` for every sample in `spikes/a2ui/samples/*.jsonl`.
  - The page renders the sample's messages with `MessageProcessor` (with `validationConfig: STRICT_VALIDATION`) and `A2uiSurface`, client side only.
  - A sample that `parseResponse` rejected is saved with no messages. The browser therefore never sees invalid replies, and "renders" can be at most "valid". It measures whether accepted output really renders.
  - **Renders** means four things: a surface exists, nothing threw during processing and no error boundary caught a crash, there are 0 console errors, page errors or outbound `error` messages, and the surface is not empty (it has text and is at least 24px tall).
- Round trip:
  - For each Answer Input and Setup sample, the script fills every text field with a unique value, clicks the first choice chip (Answer Input only) and clicks the last button.
  - It then reads the outbound `action` message captured through `outboundListener` with `unifiedOutbound: true`.
  - A sample passes when there is exactly 1 action, every filled value is in its context, and the picked choice is in the context as a non-empty list.
- Fits task (`spikes/a2ui/structure.ts`), a structural check on top of validity:
  - Prep Brief: at least 3 questions to ask, and no inputs.
  - Answer Input: the controls match the question type (4 STAR fields or StarAnswerForm, a ChoicePicker, or a free-text field), the submit context covers every bound path, and every bound value is initialised.
  - Setup: title and company are extracted into `/role`, the form has at least 2 TextFields and a ChoicePicker, and the confirm context covers every bound path.
- Control samples: two hand-written samples confirm that the round trip works, and two broken ones confirm that failures are detected.

To reproduce:

```sh
pnpm exec tsx --env-file=.env.local spikes/a2ui/generate.ts --run=<name> [--formats=express,json] [--catalog=basic|custom] [--model=...] [--id-rule=on]
pnpm dev --port 3417
pnpm exec tsx spikes/a2ui/verify.ts
pnpm exec tsx spikes/a2ui/report.ts
```

## Results

n is the number of calls in the cell. Prep Brief has no round trip. Cost per call is the OpenRouter-reported cost, including prompt caching.

| model, catalog, format | surface | n | valid | renders | fits task | round trip | custom used | raw Markdown visible | out tokens (mean) | in tokens (mean) | latency p50 | cost/call |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| luna, basic, Express | Prep Brief | 12 | 11/12 | 11/12 | 11/12 | n/a | n/a | 0/12 | 487 | 4866 | 4.8 s | $0.0003 |
| luna, basic, Express | Answer Input | 12 | 12/12 | 12/12 | 12/12 | 12/12 | n/a | 0/12 | 296 | 4862 | 3.2 s | $0.0002 |
| luna, basic, Express | Setup | 12 | 11/12 | 11/12 | 11/12 | 11/12 | n/a | 0/12 | 607 | 4893 | 5.4 s | $0.0004 |
| luna, basic, JSON (SDK prompt only) | Prep Brief | 4 | 2/4 | 2/4 | 2/4 | n/a | n/a | 0/4 | 619 | 8810 | 5.3 s | $0.0007 |
| luna, basic, JSON (SDK prompt only) | Answer Input | 4 | 0/4 | 0/4 | 0/4 | 0/4 | n/a | 0/4 | 385 | 8806 | 4.0 s | $0.0003 |
| luna, basic, JSON (SDK prompt only) | Setup | 4 | 0/4 | 0/4 | 0/4 | 0/4 | n/a | 0/4 | 700 | 8837 | 6.3 s | $0.0007 |
| luna, basic, JSON + id rule | Prep Brief | 12 | 12/12 | 12/12 | 12/12 | n/a | n/a | **6/12** | 575 | 8826 | 5.2 s | $0.0005 |
| luna, basic, JSON + id rule | Answer Input | 12 | 12/12 | 12/12 | 12/12 | 12/12 | n/a | 0/12 | 403 | 8822 | 3.3 s | $0.0004 |
| luna, basic, JSON + id rule | Setup | 12 | 11/12 | 11/12 | 11/12 | 11/12 | n/a | 0/12 | 690 | 8853 | 5.0 s | $0.0005 |
| luna, custom, Express | Prep Brief | 8 | 8/8 | 8/8 | 8/8 | n/a | 8/8 | 0/8 | 633 | 5202 | 5.2 s | $0.0004 |
| luna, custom, Express | Answer Input | 8 | 8/8 | 8/8 | 8/8 | 8/8 | 4/4 behavioural | 0/8 | 255 | 5200 | 3.2 s | $0.0003 |
| sonnet 5.5, basic, Express | Prep Brief | 2 | 2/2 | 2/2 | 2/2 | n/a | n/a | **2/2** | 1012 | 7233 | 7.0 s | $0.0246 |
| sonnet 5.5, basic, Express | Answer Input | 2 | 2/2 | 2/2 | 2/2 | 2/2 | n/a | 0/2 | 453 | 7225 | 3.1 s | $0.0190 |
| sonnet 5.5, basic, Express | Setup | 2 | 2/2 | 2/2 | 2/2 | 2/2 | n/a | 0/2 | 771 | 7275 | 4.2 s | $0.0223 |

Headline for the task's 24-call design (4 inputs x 2 formats x 3 surfaces, luna, basic catalog, r1): Express is 12/12 valid and renders, while direct JSON with the SDK's prompt only is 2/12.

Totals:

- **Express on luna, basic catalog:** 34/36 valid, and 34/36 render with no errors.
- **Direct JSON on luna, basic catalog, SDK prompt only:** 2/12 valid.
- **Direct JSON on luna with one added prompt line about ids:** 35/36 valid.
- **Agreement between the agent and the browser:** every sample that `parseResponse` accepted rendered in the browser with 0 console errors. No sample was valid but failed to render.
- **Round trip:** 58/58 for the valid Answer Input and Setup samples across all runs, including ChoicePicker values and the custom StarAnswerForm.

Spend: 108 calls tagged `a2ui-spike`, $0.174 of the $0.40 cap.

- luna: 102 calls for $0.042, including 2 smoke calls that are not in the table.
- Sonnet 5.5: 6 calls for $0.132.

Caveat: n is small (4 inputs, up to 3 runs). A 2/36 failure rate is consistent with a real rate anywhere from about 1% to 18%.

## Screenshots

Good:

- Prep Brief, basic catalog: ![](assets/a2ui-good-prep-brief-basic.png)
- Prep Brief, custom catalog (SkillMatrix and TopicTimeline): ![](assets/a2ui-good-prep-brief-custom.png)
- Answer Input, pick the best approach (ChoicePicker chips and a justification field): ![](assets/a2ui-good-answer-choice.png)
- Answer Input, behavioural (custom StarAnswerForm): ![](assets/a2ui-good-answer-star-custom.png)
- Setup confirmation, with values extracted and preselected: ![](assets/a2ui-good-setup-confirm.png)

Bad:

- Raw Markdown in Text, because no Markdown renderer is provided (Sonnet, Prep Brief): ![](assets/a2ui-bad-raw-markdown.png)
- A broken tree (dangling child) passed straight to the renderer with strict validation: the processor rejects it and nothing renders: ![](assets/a2ui-bad-broken-tree-strict.png)
- A sample `parseResponse` rejected, so nothing is rendered: ![](assets/a2ui-bad-invalid-no-surface.png)

## Failure modes observed

1. **Direct JSON uses hyphenated ids.** v1.0 requires component ids to be UAX #31 identifiers, but the SDK's direct JSON prompt never says so.
   - Luna used ids like `submit-label` in 10/12 replies, and every one was rejected.
   - One added prompt line fixed it (35/36).
   - Express never hits this, because its ids are variable names.
2. **Express tree errors (2/36):** one orphaned component that the root could not reach, and one dangling child reference. The agent parser caught both with clear messages (`A2uiIntegrityError`).
3. **Malformed direct JSON (1/36):** a missing comma.
4. **The renderer's default validation is silent.** With default options, `MessageProcessor` accepted an unknown component and a dangling child. It did not throw, log or send an `error` message, and the surface rendered empty (control samples, and `spikes/a2ui/strict-check.ts`).
   - With `validationConfig: STRICT_VALIDATION`, both throw and emit `VALIDATION_FAILED` or `INTEGRITY_ERROR` messages. The final browser run used strict mode.
   - So we need both: strict mode on the renderer, and `parseResponse` or `validatePayload` on the server before anything is sent.
5. **Raw Markdown.** v1.0 `Text` renders Markdown only when the app provides a renderer (`MarkdownComponentContext`). Without one, `**Key skills**` shows literally.
   - It appeared in 6/12 direct JSON Prep Briefs and 2/2 Sonnet Prep Briefs, and in none of the 52 Express luna samples. The check looks for `**`, `#`, `- ` or `1. ` at the start of a line in each Text component's string.
   - Fix: provide a Markdown component, or forbid Markdown in the prompt.
6. **The basic catalog has no headings.** v1.0 `Text` variants are only `body` and `caption`, so a basic Prep Brief is a flat list of same-size lines in a grey card. The custom catalog version is clearly more readable.
7. **The default look needs theming.** The basic catalog draws a grey card with a shadow, and a Button sits indented relative to the fields (visible in the Setup screenshot). This is fixable with the `--a2ui-*` CSS variables, but it is work.
8. **SDK friction:**
   - `MessageProcessor.getRendererCapabilities()` emits the key `"v1.0"`, but `@a2ui/agent` 0.2.1 looks for `"1.0"`, so the inner entry must be passed instead.
   - Express signatures do not list enum values for keys nested in list-of-map props, so the custom component schemas put them in the descriptions.
   - The basic components are Lit custom elements, so the renderer is loaded with `next/dynamic` and `ssr: false`.
9. **Prompt size.** The direct JSON snippet is a full JSON Schema dump with no examples, about 8.8k input tokens against 4.9k for Express, which ships 2 examples. Express also produced about 12 to 27% fewer output tokens than direct JSON with the id rule.

No retry was tested. Every invalid reply comes with a precise error message, so one repair turn that includes the error would probably fix most of them. That is untested.

## Options

### Per surface: keep A2UI or fall back to typed JSON

**Answer Input**

- Keep A2UI:
  - 20/20 valid luna replies on Express, counting basic and custom.
  - The round trip works every time, including choices and STAR fields.
  - The control set really does vary by question.
  - Cost: server-side validation, theming, and one retry path.
- Typed JSON (a question type plus options, rendered by our own fixed forms):
  - Simplest and fully predictable.
  - But every new control shape needs code, which is the case ADR 0006 wanted A2UI for.

**Prep Brief**

- Keep A2UI:
  - 19/20 valid on Express, basic and custom combined.
  - Needs the custom catalog (or a Markdown renderer) to look acceptable.
  - With SkillMatrix and TopicTimeline the model mostly fills fixed slots, which is close to typed JSON anyway.
- Typed JSON (skills, topics and questions arrays, rendered by our components):
  - No validity risk, easy to style, and the content fits a fixed shape.
  - Loses only the freedom to vary sections by role, which the samples barely used.

**Setup confirmation**

- Keep A2UI: 11/12 valid on Express, and the round trip works. However, the form is always the same 4 fields. The varying part is the extracted values, not the layout.
- Typed JSON (extract `{title, seniority, company, skills}`, then our own form):
  - Fewer failure points, and the edited values come back as a typed object.
  - Matches the ADR's own rule ("fixed shape, so typed JSON").

### Express vs direct JSON

- **Express:**
  - Built-in examples, about 45% fewer input tokens, fewer output tokens, and no id pitfall.
  - Its errors are structural and well reported.
  - Downside: a Google-specific DSL that is harder to eyeball or hand-edit, and it depends on the agent SDK's compiler.
- **Direct JSON:**
  - Standard JSON that we could constrain with OpenRouter structured outputs.
  - Needs our own prompt rules: ids, and no Markdown.
  - Costs about 1.8x the input tokens.
  - Without the id rule it is unusable (2/12).

### Basic vs custom catalog

- **Basic:**
  - Zero component code.
  - Looks generic: no headings, raw Markdown unless we add a renderer.
- **Custom (basic plus SkillMatrix, TopicTimeline and StarAnswerForm):**
  - 16/16 valid, and the model used the custom component every time it applied.
  - Prep Briefs look structured, and our styling is under our control.
  - Cost: each component is a Zod API plus a React view to maintain.
  - Adds about 340 input tokens.

## Recommendation (for discussion)

- Express format with the custom catalog.
- Keep A2UI for the **Answer Input**, which is where layout varies and the round trip is proven.
- Use typed JSON for the **Setup confirmation**.
- For the **Prep Brief**, either option is defensible. I lean towards typed JSON unless we expect role-specific sections.
- Whatever is chosen, always validate with `parseResponse` on the server, add one repair retry, and provide a Markdown renderer or ban Markdown in the prompt.

## Files

- Spike page: `src/app/spike/a2ui/`
- Catalogs and renderer: `src/lib/a2ui/`
- Harness, inputs, samples, `results/verify.json` and full-page screenshots: `spikes/a2ui/`
