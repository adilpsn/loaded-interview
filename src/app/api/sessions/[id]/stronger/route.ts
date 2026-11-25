import { requestStrongerAnswer } from "@/lib/interview/service";
import { sessions } from "@/lib/interview/store";
import { respond } from "@/lib/server/errors";
import { llm } from "@/lib/server/llm";

export async function POST(request: Request, { params }: RouteContext<"/api/sessions/[id]/stronger">) {
  const { id } = await params;
  return respond(async () => requestStrongerAnswer(llm(), sessions, id, await request.json().catch(() => ({}))));
}
