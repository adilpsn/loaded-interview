import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { A2uiGenerator, CatalogConfig, ExpressFormatFactory } from "@a2ui/agent";
import { agentBasicCatalog, agentCustomCatalog } from "../../src/lib/a2ui/catalogs";
import type { Sample } from "../../src/lib/a2ui/sample";

const basic = new A2uiGenerator([new CatalogConfig(agentBasicCatalog)]).createProcessor(
  { supportedCatalogIds: [agentBasicCatalog.id] },
  new ExpressFormatFactory(),
);
const custom = new A2uiGenerator([new CatalogConfig(agentCustomCatalog)]).createProcessor(
  { supportedCatalogIds: [agentCustomCatalog.id] },
  new ExpressFormatFactory(),
);

const textForm = `<a2ui>
surface("answer")
$/answer/text = ""
root = Column([question, field, submit])
question = Text("Tell me about a time you shipped an LLM feature.")
field = TextField("Your answer", $/answer/text, "Type here", "longText")
submit = Button(Text("Submit"), "primary", Event("submit_answer", {text: $/answer/text}))
</a2ui>`;

const starForm = `<a2ui>
surface("answer")
$/answer = {situation: "", task: "", action: "", result: ""}
root = Column([question, form])
question = Text("Describe a conflict with a teammate.")
form = StarAnswerForm($/answer/situation, $/answer/task, $/answer/action, $/answer/result, "Be specific", Event("submit_answer", {situation: $/answer/situation, task: $/answer/task, action: $/answer/action, result: $/answer/result}))
</a2ui>`;

function sample(id: string, raw: string, catalog: "basic" | "custom"): Sample {
  const processor = catalog === "basic" ? basic : custom;
  const parts = processor.parseResponse(raw);
  const messages = parts.flatMap((part) => (part.type === "a2ui" ? part.a2ui : []));
  return { id, surface: "answer-input", format: "express", catalog, model: "handwritten", inputId: id, raw, valid: true, messages };
}

function control(id: string, components: unknown[]): Sample {
  const messages = [{ version: "1.0", createSurface: { surfaceId: "control", catalogId: agentBasicCatalog.id, components } }];
  return { id, surface: "prep-brief", format: "json", catalog: "basic", model: "control", inputId: id, raw: "", valid: false, messages };
}

const samples = [
  sample("hw-text-form", textForm, "basic"),
  sample("hw-star-form", starForm, "custom"),
  control("control-unknown-component", [{ id: "root", component: "SkillMatrix", skills: [] }]),
  control("control-dangling-child", [{ id: "root", component: "Column", children: ["missing"] }]),
];
writeFileSync(join(import.meta.dirname, "samples", "00-handwritten.jsonl"), samples.map((s) => JSON.stringify(s)).join("\n") + "\n");
console.log(JSON.stringify(samples[0].messages, null, 1));
