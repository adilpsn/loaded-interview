import { answerFollowUp } from "@/lib/interview/service";
import { sessions } from "@/lib/interview/store";
import { respond } from "@/lib/server/errors";
import { llm } from "@/lib/server/llm";

export async function POST(request: Request, { params }: RouteContext<"/api/sessions/[id]/follow-up">) {
  const { id } = await params;
  return respond(async () => answerFollowUp(llm(), sessions, id, await request.json().catch(() => ({}))));
}
