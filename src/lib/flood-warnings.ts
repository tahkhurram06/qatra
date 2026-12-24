import type { Report } from "./types";

/** How many flood reports, how close and how recent, make a warning. */
export const MIN_REPORTS = 3;
export const DISTANCE_M = 1000;
export const WINDOW_HOURS = 6;

export interface FloodWarning {
  lat: number;
  lng: number;
  /** Size of the circle drawn on the map. */
  radius: number;
  count: number;
  latest: number;
  includesDemo: boolean;
}

/** Metres between two points; accurate enough across one city. */
function distance(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = Math.PI / 180;
  const x = (b.lng - a.lng) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  const y = (b.lat - a.lat) * rad;
  return Math.hypot(x, y) * 6_371_000;
}

/** Groups of open, recent flood reports near each other, biggest first. */
export function findFloodWarnings(reports: Report[], now: number): FloodWarning[] {
  let left = reports.filter(
    (r) =>
      r.type === "flood" &&
      r.status !== "fixed" &&
      // 1 means Gemini saw no clear water problem in the photo.
      r.urgency !== 1 &&
      now - r.createdAt <= WINDOW_HOURS * 3_600_000,
  );
  const warnings: FloodWarning[] = [];

  while (left.length >= MIN_REPORTS) {
    // Start from the report with the most others around it.
    let group: Report[] = [];
    for (const centre of left) {
      const near = left.filter((r) => distance(centre, r) <= DISTANCE_M);
      if (near.length > group.length) group = near;
    }
    if (group.length < MIN_REPORTS) break;

    const lat = group.reduce((sum, r) => sum + r.lat, 0) / group.length;
    const lng = group.reduce((sum, r) => sum + r.lng, 0) / group.length;
    warnings.push({
      lat,
      lng,
      radius: Math.max(400, ...group.map((r) => distance({ lat, lng }, r) + 150)),
      count: group.length,
      latest: Math.max(...group.map((r) => r.createdAt)),
      includesDemo: group.some((r) => r.isDemo),
    });
    left = left.filter((r) => !group.includes(r));
  }

  return warnings;
}
