import { loadSession } from "@/lib/interview/service";
import { sessions } from "@/lib/interview/store";
import { respond } from "@/lib/server/errors";

export async function GET(_request: Request, { params }: RouteContext<"/api/sessions/[id]">) {
  const { id } = await params;
  return respond(() => loadSession(sessions, id));
}
