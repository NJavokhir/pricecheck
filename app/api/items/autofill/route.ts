import { requireUser } from "@/lib/auth";
import { describeImages } from "@/lib/ai";
import { errorResponse } from "@/lib/http";
import { uploadImage } from "@/lib/ingest";

export const maxDuration = 60;

/** Uploads contributor photos to Blob and returns an AI description to prefill the form. */
export async function POST(req: Request) {
  try {
    await requireUser();
    const form = await req.formData();
    const files = form.getAll("images").filter((f): f is File => f instanceof File).slice(0, 3);
    if (!files.length) return Response.json({ error: "images required" }, { status: 400 });
    const urls = await Promise.all(
      files.map(async (f) => uploadImage(Buffer.from(await f.arrayBuffer()), f.type || "image/jpeg", "items")),
    );
    const hint = String(form.get("hint") || "") || undefined;
    const description = await describeImages(urls, hint);
    return Response.json({ imageUrls: urls, description });
  } catch (err) {
    return errorResponse(err);
  }
}
