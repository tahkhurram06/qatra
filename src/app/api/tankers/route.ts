import { connection } from "next/server";
import { getStore } from "@/lib/store";
import { isInKarachi } from "@/lib/report-rules";
import {
  GALLONS,
  MAX_ADDRESS,
  MAX_AREA,
  MAX_NAME,
  normalizePhone,
} from "@/lib/tanker-rules";
import type { NewTankerRequest } from "@/lib/types";
import { addressKey } from "@/lib/visitor";

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

/** Returns the checked request, or a message saying what is wrong. */
function parse(body: unknown): NewTankerRequest | string {
  if (typeof body !== "object" || body === null) return "The request is empty.";
  const data = body as Record<string, unknown>;

  const text = (value: unknown, max: number) => {
    const trimmed = typeof value === "string" ? value.trim() : "";
    return trimmed.length > 0 && trimmed.length <= max ? trimmed : null;
  };

  const name = text(data.name, MAX_NAME);
  const area = text(data.area, MAX_AREA);
  const address = text(data.address, MAX_ADDRESS);
  const phone = typeof data.phone === "string" ? normalizePhone(data.phone) : null;
  const gallons = GALLONS.find((size) => size === data.gallons);

  if (!name) return "Enter your name.";
  if (!phone) return "Enter a valid phone number, for example 0300 1234567.";
  if (!area) return "Enter your area.";
  if (!address) return "Enter your address.";
  if (!gallons) return "Choose how much water you need.";

  // Sharing where to deliver is optional.
  const { lat, lng } = data;
  const home = typeof lat === "number" && typeof lng === "number" && isInKarachi(lat, lng);

  return { name, phone, area, address, gallons, lat: home ? lat : null, lng: home ? lng : null };
}

/** Only the number waiting. The list itself holds private details. */
export async function GET() {
  await connection();
  try {
    const tankers = await getStore().listTankers();
    return Response.json({ waiting: tankers.filter((t) => t.status === "waiting").length });
  } catch (error) {
    console.error(error);
    return fail(500, "The queue could not be loaded.");
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "The request could not be read.");
  }

  const input = parse(body);
  if (typeof input === "string") return fail(400, input);

  try {
    const store = getStore();
    if (!(await store.hit(`tanker-from:${addressKey(request)}`, 3_600_000, 10))) {
      return fail(429, "Too many requests from this connection. Try again in an hour.");
    }
    const tankers = await store.listTankers();
    if (tankers.some((t) => (t.status === "waiting" || t.status === "on_the_way") && t.phone === input.phone)) {
      return fail(409, "This phone number already has a request in the queue.");
    }
    const tanker = await store.createTanker(input);
    // The id is the person's private ticket.
    return Response.json({ id: tanker.id }, { status: 201 });
  } catch (error) {
    console.error(error);
    return fail(500, "Your request could not be saved. Please try again.");
  }
}
