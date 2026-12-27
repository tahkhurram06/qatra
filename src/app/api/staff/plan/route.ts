import { makePlan } from "@/lib/plan";
import { signedIn } from "@/lib/staff-auth";
import { getStore } from "@/lib/store";

export const maxDuration = 60;

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

/** Asks Gemini which open reports to attend first. */
export async function POST() {
  if (!(await signedIn())) return fail(401, "Please sign in.");
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return fail(503, "Gemini is not set up.");

  try {
    const reports = await getStore().listReports();
    if (!reports.some((r) => r.status !== "fixed")) return fail(409, "There are no open reports.");
    return Response.json(await makePlan(apiKey, reports));
  } catch (error) {
    // Only the message: the full error can carry the request and its key.
    console.error(`Plan failed: ${error instanceof Error ? error.message : error}`);
    return fail(502, "Gemini could not make a plan right now. Try again in a minute.");
  }
}
