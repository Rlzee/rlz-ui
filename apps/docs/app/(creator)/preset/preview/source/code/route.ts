import { generateComponentSource } from "@creator/features/export/lib/generated-source.server";
import { readSourcePreviewRequest } from "@creator/features/live-preview/lib/source-preview/request.server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await readSourcePreviewRequest(request);
  if (body instanceof Response) return body;
  try {
    return Response.json(await generateComponentSource(body.slug, body.edits[body.slug], body.edits, body.icons));
  } catch (error) {
    console.error("Component source generation failed:", error);
    return new Response("Unable to generate component source.", { status: 400 });
  }
}
