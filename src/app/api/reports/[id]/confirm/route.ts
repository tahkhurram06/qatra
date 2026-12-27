import { cookies } from "next/headers";
import { getStore } from "@/lib/store";

const ID = /^[0-9a-f-]{36}$/;
const DEVICE_COOKIE = "qatra-device";

/** "This affects me too". Counted once per browser, using a random id in a cookie. */
export async function POST(_request: Request, ctx: RouteContext<"/api/reports/[id]/confirm">) {
  const { id } = await ctx.params;
  if (!ID.test(id)) return Response.json({ error: "Report not found." }, { status: 404 });

  const jar = await cookies();
  let device = jar.get(DEVICE_COOKIE)?.value;
  if (!device || !ID.test(device)) {
    device = crypto.randomUUID();
    jar.set(DEVICE_COOKIE, device, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 365,
    });
  }

  try {
    const affected = await getStore().confirmReport(id, device);
    if (affected === null) return Response.json({ error: "Report not found." }, { status: 404 });
    return Response.json({ affected });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "That could not be saved. Please try again." }, { status: 500 });
  }
}
