import { afterEach, describe, expect, it, vi } from "vitest";
import { OpenRouterError } from "../llm/openrouter";
import { respond } from "./errors";

const cvLine = "Led migration of 40 services to Kubernetes at Acme GmbH";

describe("respond", () => {
  afterEach(() => vi.restoreAllMocks());

  function logged(error: unknown) {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    return respond(async () => {
      throw error;
    }).then((response) => ({ response, text: spy.mock.calls.flat().map(String).join(" ") }));
  }

  it("keeps model output out of the log when parsing fails", async () => {
    let parseError: unknown;
    try {
      JSON.parse(`{"quote": ${cvLine}}`);
    } catch (error) {
      parseError = error;
    }
    const { response, text } = await logged(parseError);
    expect(response.status).toBe(502);
    expect(text).toContain("SyntaxError");
    expect(text).not.toContain("Led migrat");
  });

  it("logs only the status of a provider error", async () => {
    const { text } = await logged(new OpenRouterError(cvLine, 500, { echo: cvLine }));
    expect(text).toContain("OpenRouterError 500");
    expect(text).not.toContain("Kubernetes");
  });
});
