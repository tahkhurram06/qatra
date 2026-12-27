import { getStore } from "@/lib/store";
import { deviceId } from "@/lib/visitor";

const ID = /^[0-9a-f-]{36}$/;

/** "This affects me too". Counted once per browser, using a random id in a cookie. */
export async function POST(_request: Request, ctx: RouteContext<"/api/reports/[id]/confirm">) {
  const { id } = await ctx.params;
  if (!ID.test(id)) return Response.json({ error: "Report not found." }, { status: 404 });

  try {
    const affected = await getStore().confirmReport(id, await deviceId());
    if (affected === null) return Response.json({ error: "Report not found." }, { status: 404 });
    return Response.json({ affected });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "That could not be saved. Please try again." }, { status: 500 });
  }
}
