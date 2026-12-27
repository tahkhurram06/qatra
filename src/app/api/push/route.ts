import { isPushAddress, pushKeys } from "@/lib/push";
import { isInKarachi } from "@/lib/report-rules";
import { getStore } from "@/lib/store";
import { addressKey, deviceId } from "@/lib/visitor";

const KEY = /^[A-Za-z0-9_-]{10,200}={0,2}$/;
const TICKET = /^[0-9a-f-]{36}$/;

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

/** The public half of the server's key, which a browser needs to subscribe. */
export async function GET() {
  try {
    return Response.json({ publicKey: (await pushKeys()).publicKey });
  } catch (error) {
    console.error(error);
    return fail(500, "Alerts could not be set up.");
  }
}

/** Saves what a phone wants to hear about: its home, its tanker, or neither. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const endpoint = body?.subscription?.endpoint;
  const { p256dh, auth } = body?.subscription?.keys ?? {};
  if (typeof endpoint !== "string" || endpoint.length > 1000 || !isPushAddress(endpoint)) {
    return fail(400, "This browser's alerts are not supported.");
  }
  if (!KEY.test(p256dh ?? "") || !KEY.test(auth ?? "")) return fail(400, "Alerts could not be set up.");

  let home: { lat: number; lng: number } | null | undefined;
  if (body.home === null) home = null;
  else if (body.home) {
    const { lat, lng } = body.home;
    if (typeof lat !== "number" || typeof lng !== "number" || !isInKarachi(lat, lng)) {
      return fail(400, "The location must be in Karachi.");
    }
    home = { lat, lng };
  }
  const ticketId = typeof body.ticketId === "string" && TICKET.test(body.ticketId) ? body.ticketId : undefined;

  try {
    const store = getStore();
    if (!(await store.hit(`alerts:${addressKey(request)}`, 3_600_000, 60))) {
      return fail(429, "Too many tries. Please wait a while.");
    }
    const lang = body.lang === "ur" ? "ur" : "en";
    await store.saveSub({ endpoint, p256dh, auth, lang, device: await deviceId() }, { home, ticketId });
    return Response.json({ ok: true });
  } catch (error) {
    console.error(error);
    return fail(500, "Alerts could not be set up.");
  }
}
