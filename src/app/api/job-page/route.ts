import { respond } from "@/lib/server/errors";
import { readJobPage } from "@/lib/server/job-page";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  return respond(() => readJobPage(body.url));
}
