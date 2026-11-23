import { MessageProcessor, STRICT_VALIDATION } from "@a2ui/web_core";
import { agentBasicCatalog } from "../../src/lib/a2ui/catalogs";

const payloads = {
  unknown: [{ id: "root", component: "SkillMatrix", skills: [] }],
  dangling: [{ id: "root", component: "Column", children: ["missing"] }],
};
for (const [name, components] of Object.entries(payloads)) {
  for (const strict of [false, true]) {
    const events: unknown[] = [];
    const processor = new MessageProcessor([agentBasicCatalog], undefined, {
      outboundListener: (message) => {
        events.push(message);
      },
      unifiedOutbound: true,
      errorHandler: (error) => {
        events.push({ handler: error });
      },
      ...(strict ? { validationConfig: STRICT_VALIDATION } : {}),
    });
    let thrown: string | undefined;
    try {
      processor.processMessages([
        { version: "1.0", createSurface: { surfaceId: "s", catalogId: agentBasicCatalog.id, components } },
      ] as never);
    } catch (error) {
      thrown = String(error);
    }
    console.log(name, strict ? "strict" : "default", "thrown:", thrown?.slice(0, 160), "events:", JSON.stringify(events).slice(0, 300));
  }
}
