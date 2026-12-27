import { distance } from "@/lib/geo";
import { getStore } from "@/lib/store";
import { VOTES_TO_REOPEN } from "@/lib/store/store";
import { addressKey, deviceId } from "@/lib/visitor";

const ID = /^[0-9a-f-]{36}$/;
/** Only someone this close can say what the place looks like now. */
const NEARBY_M = 500;

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

/** "Still not fixed". Enough people nearby open the report again. */
export async function POST(request: Request, ctx: RouteContext<"/api/reports/[id]/reopen">) {
  const { id } = await ctx.params;
  const body = await request.json().catch(() => null);
  if (typeof body?.lat !== "number" || typeof body?.lng !== "number") return fail(400, "Add a location.");

  try {
    const store = getStore();
    const report = ID.test(id) ? await store.getReport(id) : null;
    if (!report || report.held) return fail(404, "Report not found.");
    if (report.status !== "fixed") return fail(409, "This report is already open.");
    if (distance(body, report) > NEARBY_M) return fail(403, "Only people near the spot can say this.");
    if (!(await store.hit(`reopen:${addressKey(request)}`, 3_600_000, 20))) {
      return fail(429, "Too many tries. Please wait a while.");
    }

    const result = await store.notFixed(id, await deviceId());
    if (!result) return fail(409, "This report is already open.");
    if (result.reopened) await store.record("Residents", `Reopened a report marked fixed (${result.votes} people)`);
    return Response.json({ ...result, needed: VOTES_TO_REOPEN });
  } catch (error) {
    console.error(error);
    return fail(500, "That could not be saved. Please try again.");
  }
}
