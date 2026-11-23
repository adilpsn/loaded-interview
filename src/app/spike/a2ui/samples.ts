import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Sample } from "@/lib/a2ui/sample";

const SAMPLES_DIR = join(process.cwd(), "spikes", "a2ui", "samples");

export async function loadSamples(): Promise<Sample[]> {
  const files = (await readdir(SAMPLES_DIR)).filter((name) => name.endsWith(".jsonl")).sort();
  const contents = await Promise.all(files.map((name) => readFile(join(SAMPLES_DIR, name), "utf8")));
  return contents.flatMap((text) =>
    text
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line) as Sample),
  );
}
