import { startSession } from "@/lib/interview/service";
import { sessions } from "@/lib/interview/store";
import { respond } from "@/lib/server/errors";
import { llm } from "@/lib/server/llm";

export async function POST(request: Request) {
  return respond(async () => startSession(llm(), sessions, await request.json().catch(() => ({}))));
}
