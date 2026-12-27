import { after, connection } from "next/server";
import { tellNeighbours } from "@/lib/push";
import { isInKarachi, MAX_NOTE, MAX_PHOTO_CHARS, PHOTO } from "@/lib/report-rules";
import { getStore } from "@/lib/store";
import type { NewReport } from "@/lib/types";
import { rateReport } from "@/lib/urgency";
import { addressKey, deviceId } from "@/lib/visitor";

/** Leaves room for the Gemini rating that runs after the reply. */
export const maxDuration = 60;

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** A report saved offline keeps the time it was made, up to this long ago. */
const OLDEST_MS = 48 * 3_600_000;

// How many reports one phone, and one network address, may send in an hour.
// The address limit is higher: many phones can share one on a mobile network.
const HOUR = 3_600_000;
const PER_DEVICE = 10;
const PER_ADDRESS = 60;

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

/** Every public report, newest first. Photos are fetched one at a time. */
export async function GET() {
  await connection();
  try {
    const reports = await getStore().listReports();
    return Response.json(reports.filter((r) => !r.held));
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
    const existing = id && (await store.getReport(id));
    if (existing) return Response.json(existing);

    const device = await deviceId();
    if (
      !(await store.hit(`report:${device}`, HOUR, PER_DEVICE)) ||
      !(await store.hit(`report-from:${addressKey(request)}`, HOUR, PER_ADDRESS))
    ) {
      return fail(429, "Too many reports from this phone. Try again in an hour.");
    }

    const report = await store.createReport(parsed.input, parsed.photo, device);
    // Runs after the reply, so sending a report never waits on Gemini.
    after(async () => {
      await rateReport(report, parsed.photo);
      // Read again: a photo with no water problem is now held back.
      const rated = await store.getReport(report.id);
      if (rated) await tellNeighbours(rated, device);
    });
    return Response.json(report, { status: 201 });
  } catch (error) {
    console.error(error);
    return fail(500, "Your report could not be saved. Please try again.");
  }
}
