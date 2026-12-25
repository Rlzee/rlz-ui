import { compileSourcePreview } from "@creator/features/live-preview/lib/source-preview/compile.server";
import { readSourcePreviewRequest } from "@creator/features/live-preview/lib/source-preview/request.server";

export const runtime = "nodejs";

/** Only registered, local sources are compiled. Presets are bounded data, never code. */
export async function POST(request: Request) {
  const body = await readSourcePreviewRequest(request);
  if (body instanceof Response) return body;
  try {
    return Response.json(await compileSourcePreview(body.slug, body.edits, body.icons));
  } catch (error) {
    console.error("Source preview compilation failed:", error);
    return new Response(
      "Source preview compilation failed. The last valid preview was kept.",
      { status: 400 }
    );
  }
}
