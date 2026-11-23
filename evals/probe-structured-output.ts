import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { budgetedClient } from "./lib/budget";
import { CHAT_MODELS } from "../src/lib/llm/models";
import { AnswerFeedback, feedbackJsonSchema } from "../src/lib/feedback/schema";
import type { ResponseFormat } from "../src/lib/llm/openrouter";

const client = budgetedClient("probe-structured-output");
const schema = feedbackJsonSchema(false);
const messages = [
  {
    role: "system" as const,
    content: "You assess interview answers. Reply with JSON matching: questionType, overallScore (1-5), star (object with situation, task, action, result each {level: missing|weak|strong, note}) or null, rubric (array of {criterion: correctness|depth|clarity|role_relevance, score 1-5, note}) or null, strengths, improvements, summary.",
  },
  {
    role: "user" as const,
    content: "Role: junior backend engineer. Question: What is an index in a database? Answer: It makes lookups faster, like a book index, but slows down writes.",
  },
];

const formats: Record<string, ResponseFormat> = {
  json_schema_strict: { type: "json_schema", json_schema: { name: "answer_feedback", strict: true, schema } },
  json_object: { type: "json_object" },
  prompt_only: { type: "text" },
};

const rows: unknown[] = [];
for (const model of CHAT_MODELS) {
  for (const [name, responseFormat] of Object.entries(formats)) {
    try {
      const result = await client.chat({ model, messages, responseFormat, maxTokens: 1200, temperature: 0 });
      const text = result.content.replace(/^\s*```(?:json)?|```\s*$/g, "");
      let valid = false;
      let issue = "";
      try {
        const parsed = AnswerFeedback.safeParse(JSON.parse(text));
        valid = parsed.success;
        if (!parsed.success) issue = parsed.error.issues.slice(0, 2).map((i) => i.path.join(".") + ": " + i.message).join("; ");
      } catch (error) {
        issue = "not JSON: " + String(error).slice(0, 80);
      }
      rows.push({ model, format: name, ok: true, valid, issue, costUsd: result.usage.costUsd, latencyMs: Math.round(result.latencyMs) });
    } catch (error) {
      rows.push({ model, format: name, ok: false, error: String(error).slice(0, 200) });
    }
  }
}
writeFileSync(join(import.meta.dirname, "results", "structured-output-probe.json"), JSON.stringify(rows, null, 2));
console.table(rows);
