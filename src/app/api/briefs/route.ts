import { createBrief } from "@/lib/interview/service";
import { respond } from "@/lib/server/errors";
import { llm } from "@/lib/server/llm";

export async function POST(request: Request) {
  return respond(async () => createBrief(llm(), await request.json().catch(() => ({}))));
}
