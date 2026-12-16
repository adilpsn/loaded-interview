import { createHmac, timingSafeEqual } from "node:crypto";
import { AppError } from "../server/errors";
import type { SealedBrief } from "./schema";

const MAX_AGE_MS = 1000 * 60 * 60 * 24 * 180;

function key(): string {
  const secret = process.env.BRIEF_SECRET;
  if (secret) return secret;
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new AppError(500, "not_configured", "The server has no BRIEF_SECRET or OpenRouter key.");
  return createHmac("sha256", apiKey).update("loaded.brief.v1").digest("hex");
}

const sign = (payload: string, secret: string) => createHmac("sha256", secret).update(payload).digest("base64url");

export function seal(brief: SealedBrief, secret = key()): string {
  const payload = Buffer.from(JSON.stringify(brief)).toString("base64url");
  return `${payload}.${sign(payload, secret)}`;
}

export function unseal(token: unknown, secret = key(), now = Date.now()): SealedBrief {
  const stale = new AppError(400, "brief_invalid", "This prep brief can't be used any more. Build a new one from Setup.");
  if (typeof token !== "string" || token.length > 64_000) throw stale;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) throw stale;
  const expected = Buffer.from(sign(payload, secret));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) throw stale;
  let brief: SealedBrief;
  try {
    brief = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    throw stale;
  }
  if (brief?.v !== 1 || now - brief.createdAt > MAX_AGE_MS) throw stale;
  return brief;
}
