import { distance } from "./geo";
import type { Point, Report } from "./types";

// Approximate middles of Karachi neighbourhoods. A report belongs to the nearest
// one, which is good enough to compare areas but is not an official boundary.
export const AREA_CENTRES: (Point & { name: string })[] = [
  { name: "Baldia Town", lat: 24.925, lng: 66.96 },
  { name: "Clifton", lat: 24.814, lng: 67.03 },
  { name: "DHA", lat: 24.799, lng: 67.065 },
  { name: "Gulistan-e-Johar", lat: 24.92, lng: 67.134 },
  { name: "Gulshan-e-Iqbal", lat: 24.921, lng: 67.092 },
  { name: "Keamari", lat: 24.827, lng: 66.977 },
  { name: "Korangi", lat: 24.83, lng: 67.135 },
  { name: "Landhi", lat: 24.845, lng: 67.205 },
  { name: "Liaquatabad", lat: 24.904, lng: 67.043 },
  { name: "Lyari", lat: 24.87, lng: 66.999 },
  { name: "Malir", lat: 24.893, lng: 67.195 },
  { name: "Naya Nazimabad", lat: 24.975, lng: 67.02 },
  { name: "New Karachi", lat: 24.983, lng: 67.065 },
  { name: "North Karachi", lat: 24.96, lng: 67.066 },
  { name: "North Nazimabad", lat: 24.942, lng: 67.045 },
  { name: "Orangi Town", lat: 24.95, lng: 66.99 },
  { name: "PECHS", lat: 24.868, lng: 67.063 },
  { name: "Saddar", lat: 24.859, lng: 67.026 },
  { name: "Shah Faisal Colony", lat: 24.878, lng: 67.15 },
  { name: "Surjani Town", lat: 25.02, lng: 67.06 },
];

const FARTHEST_M = 4000;
export const ELSEWHERE = "Elsewhere";

export function areaOf(point: Point) {
  let best = ELSEWHERE;
  let nearest = FARTHEST_M;
  for (const area of AREA_CENTRES) {
    const metres = distance(point, area);
    if (metres <= nearest) [best, nearest] = [area.name, metres];
  }
  return best;
}

export interface AreaScore {
  name: string;
  open: number;
  fixed: number;
  /** Average time from report to fix. null until something there has been fixed. */
  fixHours: number | null;
  /** When the longest-waiting open problem was reported. */
  oldestOpen: number | null;
  includesDemo: boolean;
}

/** Areas with the most open problems first. */
export function scoreAreas(reports: Report[]): AreaScore[] {
  const areas = new Map<string, Report[]>();
  for (const report of reports) {
    const name = areaOf(report);
    areas.set(name, [...(areas.get(name) ?? []), report]);
  }
  return [...areas]
    .map(([name, list]) => {
      const open = list.filter((r) => r.status !== "fixed");
      const times = list.flatMap((r) => (r.status === "fixed" && r.fixedAt ? [r.fixedAt - r.createdAt] : []));
      return {
        name,
        open: open.length,
        fixed: list.length - open.length,
        fixHours: times.length ? times.reduce((a, b) => a + b, 0) / times.length / 3_600_000 : null,
        oldestOpen: open.length ? Math.min(...open.map((r) => r.createdAt)) : null,
        includesDemo: list.some((r) => r.isDemo),
      };
    })
    .sort((a, b) => b.open - a.open || a.name.localeCompare(b.name));
}
