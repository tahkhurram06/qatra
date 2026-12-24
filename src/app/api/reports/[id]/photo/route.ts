import { getStore } from "@/lib/store";

const ID = /^[0-9a-f-]{36}$/;

export async function GET(_request: Request, ctx: RouteContext<"/api/reports/[id]/photo">) {
  const { id } = await ctx.params;
  if (!ID.test(id)) return new Response("Not found", { status: 404 });

  try {
    const photo = await getStore().getPhoto(id);
    if (!photo) return new Response("Not found", { status: 404 });

    // Stored as "data:image/jpeg;base64,...", sent as a normal image.
    const bytes = Buffer.from(photo.slice(photo.indexOf(",") + 1), "base64");
    return new Response(bytes, {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=86400, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error(error);
    return new Response("Could not load the photo", { status: 500 });
  }
}
