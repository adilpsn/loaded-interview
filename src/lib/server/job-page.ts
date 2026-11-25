import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { parse, type HTMLElement } from "node-html-parser";
import { Agent } from "undici";
import { AppError } from "./errors";

const MAX_BYTES = 2_000_000;
const TIMEOUT_MS = 8000;
const MAX_REDIRECTS = 3;
const CANNOT_READ = "Couldn't read a job ad from that page. Some sites (LinkedIn, for example) need a login. Paste the text of the ad instead.";

export function isPublicAddress(address: string): boolean {
  if (isIP(address) === 4) {
    const [a, b] = address.split(".").map(Number);
    return !(
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19))
    );
  }
  const lower = address.toLowerCase();
  if (lower.startsWith("::ffff:")) return isPublicAddress(lower.slice(7));
  return !(lower === "::" || lower === "::1" || /^f[cd]/.test(lower) || /^fe[89ab]/.test(lower) || lower.startsWith("ff"));
}

const agent = new Agent({
  connect: {
    lookup(hostname, options, callback) {
      lookup(hostname, { all: true })
        .then((addresses) => {
          const safe = addresses.filter((entry) => isPublicAddress(entry.address));
          if (safe.length === 0 || safe.length !== addresses.length) {
            callback(new AppError(400, "blocked_url", "That address isn't a public website."), "", 4);
            return;
          }
          if ((options as { all?: boolean }).all) {
            (callback as unknown as (error: null, addresses: typeof safe) => void)(null, safe);
          } else {
            callback(null, safe[0].address, safe[0].family);
          }
        })
        .catch((error) => callback(error, "", 4));
    },
  },
});

export function checkJobUrl(raw: unknown): URL {
  let url: URL;
  try {
    url = new URL(String(raw ?? "").trim());
  } catch {
    throw new AppError(400, "invalid_input", "That isn't a valid link. It should start with https://");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new AppError(400, "invalid_input", "Only http and https links can be read.");
  }
  if (url.username || url.password || (url.port && url.port !== "80" && url.port !== "443")) {
    throw new AppError(400, "invalid_input", "That link can't be read. Paste the text of the ad instead.");
  }
  if (isIP(url.hostname.replace(/^\[|\]$/g, "")) && !isPublicAddress(url.hostname.replace(/^\[|\]$/g, ""))) {
    throw new AppError(400, "blocked_url", "That address isn't a public website.");
  }
  return url;
}

async function readLimited(response: Response): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      throw new AppError(422, "page_too_large", CANNOT_READ);
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

async function download(start: URL): Promise<string> {
  let url = start;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    let response: Response;
    try {
      response = await fetch(url, {
        redirect: "manual",
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { "User-Agent": "loaded-interview-practice/1.0", Accept: "text/html,application/xhtml+xml" },
        dispatcher: agent,
      } as RequestInit);
    } catch (error) {
      if (error instanceof AppError) throw error;
      const cause = (error as { cause?: unknown }).cause;
      if (cause instanceof AppError) throw cause;
      throw new AppError(422, "fetch_failed", CANNOT_READ);
    }
    if (response.status >= 300 && response.status < 400 && response.headers.get("location")) {
      url = checkJobUrl(new URL(response.headers.get("location")!, url).toString());
      continue;
    }
    if (!response.ok) throw new AppError(422, "fetch_failed", CANNOT_READ);
    const type = response.headers.get("content-type") ?? "";
    if (!type.includes("html")) throw new AppError(422, "not_html", CANNOT_READ);
    return readLimited(response);
  }
  throw new AppError(422, "fetch_failed", CANNOT_READ);
}

function htmlToText(html: string): string {
  const root = parse(`<div>${html}</div>`, { blockTextElements: { script: false, style: false, noscript: false } });
  return textOf(root);
}

function textOf(element: HTMLElement): string {
  element.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
  element.querySelectorAll("p, li, h1, h2, h3, h4, h5, h6, div, section, tr").forEach((block) => block.insertAdjacentHTML("afterend", "\n"));
  element.querySelectorAll("li").forEach((li) => li.insertAdjacentHTML("afterbegin", "- "));
  return element.text
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

interface JobPosting {
  "@type"?: string | string[];
  title?: string;
  description?: string;
  hiringOrganization?: { name?: string };
}

function findPosting(value: unknown): JobPosting | null {
  if (!value || typeof value !== "object") return null;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findPosting(item);
      if (found) return found;
    }
    return null;
  }
  const record = value as JobPosting & { "@graph"?: unknown };
  const type = record["@type"];
  if ((Array.isArray(type) ? type : [type]).includes("JobPosting") && record.description) return record;
  return findPosting(record["@graph"]);
}

export function extractJobText(html: string): string {
  const root = parse(html);
  for (const script of root.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const posting = findPosting(JSON.parse(script.textContent));
      if (posting?.description) {
        const company = posting.hiringOrganization?.name;
        const header = [posting.title, company].filter(Boolean).join(" at ");
        return [header, htmlToText(posting.description)].filter(Boolean).join("\n\n");
      }
    } catch {
      continue;
    }
  }
  root.querySelectorAll("script, style, noscript, nav, header, footer, svg, form, iframe, template").forEach((node) => node.remove());
  const main = root.querySelector("main") ?? root.querySelector("article") ?? root.querySelector("body") ?? root;
  return textOf(main);
}

export async function readJobPage(raw: unknown): Promise<{ text: string; url: string }> {
  const url = checkJobUrl(raw);
  const text = extractJobText(await download(url)).slice(0, 12000);
  if (text.length < 200) throw new AppError(422, "no_job_text", CANNOT_READ);
  return { text, url: url.toString() };
}
