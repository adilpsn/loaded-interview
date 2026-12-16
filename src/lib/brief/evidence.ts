import type { CvJudgement, Standing } from "./schema";

const MAX_QUOTES = 3;
const MIN_QUOTE_CHARS = 3;
const HYPHEN_BREAK = /(\p{L})-[ \t]*\r?\n[ \t]*(\p{L})/gu;

function base(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/[\u{2018}\u{2019}\u{2BC}\u{60}\u{B4}]/gu, "'")
    .replace(/[\u{201C}\u{201D}\u{AB}\u{BB}]/gu, '"')
    .replace(/[\u{2010}-\u{2015}\u{2212}]/gu, "-");
}

function flatten(text: string): string {
  return text
    .replace(/[\u{2022}\u{25AA}\u{25E6}\u{25CF}\u{B7}\u{2023}\u{2043}*]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function cvVariants(cv: string): string[] {
  const text = base(cv);
  return [...new Set([flatten(text.replace(HYPHEN_BREAK, "$1$2")), flatten(text.replace(HYPHEN_BREAK, "$1-$2"))])];
}

function quoteFragments(quote: string): string[] {
  return flatten(base(quote))
    .split(/\.{3}|\u{2026}/u)
    .map((part) => part.trim().replace(/^["'(\[]+|["')\].,;:]+$/g, "").trim())
    .filter((part) => part.length > 0);
}

export function quoteAppears(quote: string, variants: string[]): boolean {
  const fragments = quoteFragments(quote);
  if (!fragments.length || fragments.join("").length < MIN_QUOTE_CHARS) return false;
  return variants.some((cv) => {
    let from = 0;
    for (const fragment of fragments) {
      const at = cv.indexOf(fragment, from);
      if (at < 0) return false;
      from = at + fragment.length;
    }
    return true;
  });
}

export interface Grounded {
  judgement: CvJudgement;
  quotes: number;
  invented: number;
  downgradedFrom: Standing | null;
}

export function ground(judgement: CvJudgement, variants: string[]): Grounded {
  const kept: string[] = [];
  let invented = 0;
  for (const quote of judgement.evidence) {
    if (!quoteAppears(quote, variants)) invented += 1;
    else if (!kept.some((k) => flatten(k) === flatten(quote))) kept.push(quote.trim());
  }
  const evidence = judgement.verdict === "not_shown" ? [] : kept.slice(0, MAX_QUOTES);
  const unsupported = judgement.verdict !== "not_shown" && evidence.length === 0;
  return {
    judgement: unsupported
      ? { verdict: "not_shown", evidence: [], note: "Your CV doesn't show this yet." }
      : { ...judgement, evidence },
    quotes: judgement.evidence.length,
    invented,
    downgradedFrom: unsupported ? judgement.verdict : null,
  };
}
