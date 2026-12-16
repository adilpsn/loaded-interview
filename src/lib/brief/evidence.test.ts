import { describe, expect, it } from "vitest";
import { cvVariants, ground, quoteAppears } from "./evidence";

const CV = `Senior Data Engineer, Acme (2021-2024)
• Built real-
time ingestion pipelines in Kafka and Flink, 2 TB/day
• Led migration from Postgres to Snowflake, cutting cost by 30%
Skills: Python, SQL, “dbt”, Airflow`;

const v = cvVariants(CV);

describe("quoteAppears", () => {
  it("matches across whitespace, bullets and case", () => {
    expect(quoteAppears("led migration from postgres to   Snowflake", v)).toBe(true);
  });
  it("matches a word hyphenated across a line break, either way", () => {
    expect(quoteAppears("Built real-time ingestion pipelines", v)).toBe(true);
    expect(quoteAppears("Built realtime ingestion pipelines", v)).toBe(true);
  });
  it("matches curly and straight quotes alike", () => {
    expect(quoteAppears('Skills: Python, SQL, "dbt"', v)).toBe(true);
  });
  it("matches ellipsis-joined fragments in order only", () => {
    expect(quoteAppears("Led migration … cutting cost by 30%", v)).toBe(true);
    expect(quoteAppears("cutting cost by 30% ... Led migration", v)).toBe(false);
  });
  it("rejects paraphrases and invented numbers", () => {
    expect(quoteAppears("Migrated Postgres to Snowflake", v)).toBe(false);
    expect(quoteAppears("cutting cost by 40%", v)).toBe(false);
  });
  it("ignores trailing punctuation the model adds", () => {
    expect(quoteAppears("Kafka and Flink, 2 TB/day.", v)).toBe(true);
  });
  it("rejects empty and trivially short quotes", () => {
    expect(quoteAppears("", v)).toBe(false);
    expect(quoteAppears("a", v)).toBe(false);
  });
});

describe("ground", () => {
  it("keeps verified quotes and counts invented ones", () => {
    const g = ground({ verdict: "shown", evidence: ["Kafka and Flink", "ran Spark at scale"], note: "Your CV shows streaming." }, v);
    expect(g.judgement.verdict).toBe("shown");
    expect(g.judgement.evidence).toEqual(["Kafka and Flink"]);
    expect(g.invented).toBe(1);
    expect(g.downgradedFrom).toBeNull();
  });
  it("downgrades a verdict whose evidence is all invented", () => {
    const g = ground({ verdict: "partial", evidence: ["used BigQuery daily"], note: "x" }, v);
    expect(g.judgement).toEqual({ verdict: "not_shown", evidence: [], note: "Your CV doesn't show this yet." });
    expect(g.downgradedFrom).toBe("partial");
  });
  it("drops evidence on not_shown and removes duplicates", () => {
    expect(ground({ verdict: "not_shown", evidence: ["Python"], note: "n" }, v).judgement.evidence).toEqual([]);
    expect(ground({ verdict: "shown", evidence: ["Python", "python "], note: "n" }, v).judgement.evidence).toEqual(["Python"]);
  });
});
