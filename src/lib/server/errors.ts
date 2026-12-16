import { OpenRouterError } from "../llm/openrouter";

export function logFailure(context: string, error: unknown) {
  const kind = error instanceof Error ? error.constructor.name : typeof error;
  const status = error instanceof OpenRouterError ? ` ${error.status}` : "";
  console.error(`${context}: ${kind}${status}`);
}

export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export async function respond(work: () => Promise<unknown>): Promise<Response> {
  try {
    return Response.json(await work());
  } catch (error) {
    if (error instanceof AppError) {
      return Response.json({ error: error.code, message: error.message }, { status: error.status });
    }
    logFailure("Request failed", error);
    return Response.json(
      { error: "internal", message: "Something went wrong talking to the model. Please try again." },
      { status: 502 },
    );
  }
}
