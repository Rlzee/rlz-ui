import { PresetComponentCustomizationSchema, type PresetComponentCustomization } from "@rlz/registry";
import { isSourcePreviewComponent } from "./catalog";

/** Both generated code and the canvas accept bounded preset data, never source text. */
export async function readSourcePreviewRequest(request: Request): Promise<
  { slug: string; edits: Record<string, PresetComponentCustomization> } | Response
> {
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return new Response("Invalid origin", { status: 403 });
  const reader = request.body?.getReader();
  if (!reader) return new Response("Missing request body", { status: 400 });
  let text = "";
  let size = 0;
  const decoder = new TextDecoder();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 256_000) {
        await reader.cancel();
        return new Response("Preset is too large for the source preview.", { status: 413 });
      }
      text += decoder.decode(value, { stream: true });
    }
    const body = JSON.parse(text + decoder.decode());
    if (!isSourcePreviewComponent(body?.slug) || !body.edits ||
      typeof body.edits !== "object" || Array.isArray(body.edits) ||
      Object.keys(body.edits).length > 100)
      return new Response("Invalid source preview request", { status: 400 });
    return {
      slug: body.slug,
      edits: Object.fromEntries(Object.entries(body.edits).map(([key, value]) => [
        key, PresetComponentCustomizationSchema.parse(value),
      ])),
    };
  } catch {
    return new Response("Invalid source preview request", { status: 400 });
  }
}
