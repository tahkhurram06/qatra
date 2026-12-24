import { isStaff } from "@/lib/staff-auth";
import { getStore } from "@/lib/store";

const ID = /^[0-9a-f-]{36}$/;

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

/** Change a report's status. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/staff/reports/[id]">) {
  if (!(await isStaff())) return fail(401, "Please sign in.");

  const { id } = await ctx.params;
  const status = (await request.json().catch(() => null))?.status;
  if (status !== "new" && status !== "in_progress" && status !== "fixed") {
    return fail(400, "Unknown status.");
  }

  try {
    const report = ID.test(id) ? await getStore().updateReport(id, { status }) : null;
    return report ? Response.json(report) : fail(404, "Report not found.");
  } catch (error) {
    console.error(error);
    return fail(500, "The report could not be updated.");
  }
}
