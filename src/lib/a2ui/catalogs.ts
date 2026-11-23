import { z } from "zod";
import { CommonSchemas } from "@a2ui/web_core/v1_0";
import { basicCatalog } from "@a2ui/web_core/catalogs/basic/v1";

export const BASIC_CATALOG_ID = "https://rehearse.app/a2ui/catalogs/basic.json";
export const CUSTOM_CATALOG_ID = "https://rehearse.app/a2ui/catalogs/custom.json";

export type CatalogKind = "basic" | "custom";

export const BASIC_COMPONENT_NAMES = [
  "Text",
  "Icon",
  "Row",
  "Column",
  "List",
  "Card",
  "Tabs",
  "Divider",
  "Button",
  "TextField",
  "CheckBox",
  "ChoicePicker",
  "Slider",
] as const;

const BASIC_INSTRUCTIONS = "For layout, use the Row and Column components to organize other components.";

const CUSTOM_INSTRUCTIONS = `${BASIC_INSTRUCTIONS}
Prefer the Rehearse components SkillMatrix, TopicTimeline and StarAnswerForm over composing the same content from basic components.`;

export const SkillMatrixApi = {
  name: "SkillMatrix",
  schema: z
    .object({
      title: CommonSchemas.DynamicString.optional().describe("Heading shown above the matrix."),
      skills: z
        .array(
          z.object({
            name: z.string().describe("The skill, e.g. 'Retrieval-augmented generation'."),
            level: z.enum(["core", "important", "bonus"]).describe("How central the skill is to the role: core, important or bonus."),
            evidence: z.string().optional().describe("Short phrase from the job description that shows the need."),
          }),
        )
        .describe("Skills the Target Role needs, most central first."),
    })
    .describe("A table of the skills a Target Role needs, grouped by how central each is."),
};

export const TopicTimelineApi = {
  name: "TopicTimeline",
  schema: z
    .object({
      title: CommonSchemas.DynamicString.optional().describe("Heading shown above the timeline."),
      topics: z
        .array(
          z.object({
            topic: z.string().describe("Interview topic."),
            likelihood: z.enum(["high", "medium", "low"]).describe("How likely the topic comes up: high, medium or low."),
            why: z.string().describe("One sentence on why it is likely for this role."),
          }),
        )
        .describe("Likely interview topics in the order they would come up."),
    })
    .describe("An ordered list of likely interview topics with likelihood badges."),
};

export const StarAnswerFormApi = {
  name: "StarAnswerForm",
  schema: z
    .object({
      situation: CommonSchemas.DynamicString.describe("Bind to the data model, e.g. $/answer/situation."),
      task: CommonSchemas.DynamicString.describe("Bind to the data model, e.g. $/answer/task."),
      action: CommonSchemas.DynamicString.describe("Bind to the data model, e.g. $/answer/action."),
      result: CommonSchemas.DynamicString.describe("Bind to the data model, e.g. $/answer/result."),
      hint: CommonSchemas.DynamicString.optional().describe("One-line coaching hint shown above the fields."),
      submit: CommonSchemas.Action.describe("Fired by the form's submit button; its context must carry the four bound values."),
    })
    .describe("A STAR-guided answer form (Situation, Task, Action, Result) with its own submit button."),
};

export const CUSTOM_COMPONENT_APIS = [SkillMatrixApi, TopicTimelineApi, StarAnswerFormApi];

export const agentBasicCatalog = basicCatalog.derive({
  catalogId: BASIC_CATALOG_ID,
  components: [...BASIC_COMPONENT_NAMES],
  instructions: BASIC_INSTRUCTIONS,
});

export const agentCustomCatalog = basicCatalog.derive({
  catalogId: CUSTOM_CATALOG_ID,
  components: [...BASIC_COMPONENT_NAMES, ...CUSTOM_COMPONENT_APIS],
  instructions: CUSTOM_INSTRUCTIONS,
});

export function catalogIdFor(kind: CatalogKind) {
  return kind === "basic" ? BASIC_CATALOG_ID : CUSTOM_CATALOG_ID;
}

export { BASIC_INSTRUCTIONS, CUSTOM_INSTRUCTIONS };
