import { after, connection } from "next/server";
import { isInKarachi, MAX_NOTE, MAX_PHOTO_CHARS } from "@/lib/report-rules";
import { getStore } from "@/lib/store";
import type { NewReport } from "@/lib/types";
import { rateReport } from "@/lib/urgency";

/** Leaves room for the Gemini rating that runs after the reply. */
export const maxDuration = 60;

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** A report saved offline keeps the time it was made, up to this long ago. */
const OLDEST_MS = 48 * 3_600_000;
const PHOTO = /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/;

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

/** Returns the checked report, or a message saying what is wrong. */
function parse(body: unknown): { input: NewReport; photo: string } | string {
  if (typeof body !== "object" || body === null) return "The report is empty.";
  const { type, lat, lng, note = "", photo, id, takenAt } = body as Record<string, unknown>;

  if (type !== "leak" && type !== "flood") return "Choose leak or flooded street.";
  if (typeof lat !== "number" || typeof lng !== "number") return "Add a location.";
  if (!isInKarachi(lat, lng)) return "The location must be in Karachi.";
  if (typeof note !== "string" || note.length > MAX_NOTE) return "The note is too long.";
  if (typeof photo !== "string" || !PHOTO.test(photo)) return "Add a photo.";
  if (photo.length > MAX_PHOTO_CHARS) return "The photo is too large.";

  if (id !== undefined && (typeof id !== "string" || !ID.test(id))) return "The report id is wrong.";
  const now = Date.now();
  const createdAt =
    typeof takenAt === "number" && takenAt < now ? Math.max(takenAt, now - OLDEST_MS) : now;

  // Only these fields are accepted, so a visitor can't set status or urgency.
  return { input: { id, type, lat, lng, note: note.trim(), createdAt }, photo };
}

/** Every report, newest first. Photos are fetched one at a time. */
export async function GET() {
  await connection();
  try {
    return Response.json(await getStore().listReports());
  } catch (error) {
    console.error(error);
    return fail(500, "Reports could not be loaded.");
  }
}

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length")) > MAX_PHOTO_CHARS + 10_000) {
    return fail(413, "The photo is too large.");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "The report could not be read.");
  }

  const parsed = parse(body);
  if (typeof parsed === "string") return fail(400, parsed);

  try {
    const store = getStore();
    // A phone with a weak signal may send again what was already saved.
    const { id } = parsed.input;
    const existing = id && (await store.listReports()).find((r) => r.id === id);
    if (existing) return Response.json(existing);

    const report = await store.createReport(parsed.input, parsed.photo);
    // Runs after the reply, so sending a report never waits on Gemini.
    after(() => rateReport(report, parsed.photo));
    return Response.json(report, { status: 201 });
  } catch (error) {
    console.error(error);
    return fail(500, "Your report could not be saved. Please try again.");
  }
}
