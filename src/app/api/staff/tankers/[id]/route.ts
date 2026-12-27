import { isStaff } from "@/lib/staff-auth";
import { getStore } from "@/lib/store";

const ID = /^[0-9a-f-]{36}$/;

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

const STATUSES = ["waiting", "on_the_way", "delivered", "declined"] as const;

/** Send a tanker, mark it delivered or cancelled, or put it back in the queue. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/staff/tankers/[id]">) {
  if (!(await isStaff())) return fail(401, "Please sign in.");

  const { id } = await ctx.params;
  const body = await request.json().catch(() => null);
  const status = STATUSES.find((value) => value === body?.status);
  if (!status) return fail(400, "Unknown status.");

  try {
    const tanker = ID.test(id) ? await getStore().updateTanker(id, status) : null;
    return tanker ? Response.json(tanker) : fail(404, "Request not found.");
  } catch (error) {
    console.error(error);
    return fail(500, "The queue could not be updated.");
  }
}
