import { extractText, getDocumentProxy } from "unpdf";
import { AppError, respond } from "@/lib/server/errors";
import { LIMITS, sanitise } from "@/lib/guard/rules";

const MAX_BYTES = 5_000_000;

export async function POST(request: Request) {
  return respond(async () => {
    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) throw new AppError(400, "invalid_input", "Choose a PDF file.");
    if (file.size > MAX_BYTES) throw new AppError(400, "invalid_input", "That PDF is larger than 5 MB.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-") throw new AppError(400, "invalid_input", "That file isn't a PDF.");
    let text: string;
    try {
      const pdf = await getDocumentProxy(bytes);
      text = (await extractText(pdf, { mergePages: true })).text;
    } catch {
      throw new AppError(422, "unreadable_pdf", "Couldn't read text from that PDF. Paste your CV instead.");
    }
    const clean = sanitise(text).replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n");
    if (clean.length < 80) {
      throw new AppError(422, "unreadable_pdf", "That PDF has almost no text (it may be a scanned image). Paste your CV instead.");
    }
    return { text: clean.slice(0, LIMITS.cv) };
  });
}
