import { signedIn } from "@/lib/staff-auth";
import { getStore } from "@/lib/store";

const ID = /^[0-9a-f-]{36}$/;

/** The resident's photo, or with ?after=1 the staff photo of the finished work. */
export async function GET(request: Request, ctx: RouteContext<"/api/reports/[id]/photo">) {
  const { id } = await ctx.params;
  if (!ID.test(id)) return new Response("Not found", { status: 404 });
  const after = new URL(request.url).searchParams.has("after");

  try {
    const store = getStore();
    const report = await store.getReport(id);
    // Held photos, and "after" photos of reports opened again, are for staff only.
    const hidden = report?.held || (after && !report?.hasAfter);
    if (!report || (hidden && !(await signedIn()))) return new Response("Not found", { status: 404 });
    const photo = await store.getPhoto(id, after);
    if (!photo) return new Response("Not found", { status: 404 });

    // Stored as "data:image/jpeg;base64,...", sent as a normal image.
    const bytes = Buffer.from(photo.slice(photo.indexOf(",") + 1), "base64");
    return new Response(bytes, {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": report.held ? "private, no-store" : "public, max-age=86400, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error(error);
    return new Response("Could not load the photo", { status: 500 });
  }
}
