import { answerQuestion } from "@/lib/interview/service";
import { sessions } from "@/lib/interview/store";
import { respond } from "@/lib/server/errors";
import { llm } from "@/lib/server/llm";

export async function POST(request: Request, { params }: RouteContext<"/api/sessions/[id]/answers">) {
  const { id } = await params;
  return respond(async () => answerQuestion(llm(), sessions, id, await request.json().catch(() => ({}))));
}
