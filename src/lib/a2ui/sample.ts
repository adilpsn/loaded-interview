import type { CatalogKind } from "./catalogs";

export type SurfaceKind = "prep-brief" | "answer-input" | "setup-confirm";
export type FormatKind = "express" | "json";

export interface Sample {
  id: string;
  surface: SurfaceKind;
  format: FormatKind;
  catalog: CatalogKind;
  model: string;
  inputId: string;
  raw: string;
  valid: boolean;
  parseError?: string;
  messages: unknown[];
  usage?: { promptTokens: number; completionTokens: number; costUsd: number };
  latencyMs?: number;
  finishReason?: string | null;
}
