import type { ChatModel } from "../llm/models";
import type { OpenRouterClient, Usage } from "../llm/openrouter";
import { buildPrompt, critiqueMessages, type AssessmentInput, type Technique } from "./prompts";
import { AnswerFeedback, AnswerFeedbackWithAnalysis, feedbackJsonSchema } from "./schema";

export interface AssessOptions {
  technique: Technique;
  model: ChatModel;
  temperature?: number;
  maxTokens?: number;
  reasoningEffort?: "minimal" | "low" | "medium" | "high";
}

export interface Assessment {
  feedback: AnswerFeedback;
  analysis?: string;
  calls: Array<Usage & { latencyMs: number }>;
}

async function structuredCall(
  client: OpenRouterClient,
  options: AssessOptions,
  messages: Parameters<OpenRouterClient["chat"]>[0]["messages"],
  withAnalysis: boolean,
) {
  const result = await client.chat({
    model: options.model,
    messages,
    temperature: options.temperature,
    maxTokens: options.maxTokens ?? 1500,
    reasoningEffort: options.reasoningEffort,
    responseFormat: {
      type: "json_schema",
      json_schema: { name: "answer_feedback", strict: true, schema: feedbackJsonSchema(withAnalysis) },
    },
  });
  const parsed = (withAnalysis ? AnswerFeedbackWithAnalysis : AnswerFeedback).parse(JSON.parse(result.content));
  return { parsed, call: { ...result.usage, latencyMs: result.latencyMs } };
}

export async function assessAnswer(
  client: OpenRouterClient,
  input: AssessmentInput,
  options: AssessOptions,
): Promise<Assessment> {
  const plan = buildPrompt(options.technique, input);
  const first = await structuredCall(client, options, plan.messages, plan.withAnalysis);
  if (options.technique !== "self_critique") {
    const { analysis, ...feedback } = first.parsed as AnswerFeedback & { analysis?: string };
    return { feedback, analysis, calls: [first.call] };
  }
  const second = await structuredCall(client, options, critiqueMessages(input, first.parsed), false);
  return { feedback: second.parsed, calls: [first.call, second.call] };
}
