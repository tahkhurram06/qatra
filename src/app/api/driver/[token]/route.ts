import { isInKarachi } from "@/lib/report-rules";
import { getStore } from "@/lib/store";

const TOKEN = /^[0-9a-f]{32}$/;

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

const finished = () => fail(404, "This trip is finished, or the link is wrong.");

/** What the driver needs, for whoever holds the secret link, until delivery. */
export async function GET(_request: Request, ctx: RouteContext<"/api/driver/[token]">) {
  const { token } = await ctx.params;
  try {
    const tanker = TOKEN.test(token) ? await getStore().tankerByToken(token) : null;
    if (!tanker) return finished();
    const { name, phone, area, address, gallons, price, lat, lng } = tanker;
    return Response.json({ name, phone, area, address, gallons, price, lat, lng });
  } catch (error) {
    console.error(error);
    return fail(500, "The trip could not be loaded.");
  }
}

/** Where the driver's phone is now. */
export async function POST(request: Request, ctx: RouteContext<"/api/driver/[token]">) {
  const { token } = await ctx.params;
  const body = await request.json().catch(() => null);
  const { lat, lng } = body ?? {};
  if (typeof lat !== "number" || typeof lng !== "number") return fail(400, "Add a location.");
  if (!isInKarachi(lat, lng)) return fail(400, "The location must be in Karachi.");

  try {
    const saved = TOKEN.test(token) && (await getStore().setDriverPlace(token, lat, lng));
    return saved ? Response.json({ ok: true }) : finished();
  } catch (error) {
    console.error(error);
    return fail(500, "Your location could not be sent.");
  }
}
