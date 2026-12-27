import { after } from "next/server";
import { tellTanker } from "@/lib/push";
import { signedIn } from "@/lib/staff-auth";
import { getStore } from "@/lib/store";
import { MAX_PRICE } from "@/lib/tanker-rules";

export const maxDuration = 30;

const ID = /^[0-9a-f-]{36}$/;

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

const STATUSES = ["waiting", "on_the_way", "delivered", "declined"] as const;
const DONE = {
  waiting: "put back in the queue",
  on_the_way: "tanker sent",
  delivered: "marked delivered",
  declined: "cancelled",
};

/** Send a tanker (with its price), mark it delivered or cancelled, or requeue it. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/staff/tankers/[id]">) {
  const me = await signedIn();
  if (!me) return fail(401, "Please sign in.");

  const { id } = await ctx.params;
  const body = await request.json().catch(() => null);
  const status = STATUSES.find((value) => value === body?.status);
  if (!status) return fail(400, "Unknown status.");
  const price = body?.price;
  if (status === "on_the_way" && !(Number.isInteger(price) && price >= 0 && price <= MAX_PRICE)) {
    return fail(400, "Enter the agreed price in rupees.");
  }

  try {
    const store = getStore();
    const tanker = ID.test(id)
      ? await store.updateTanker(
          id,
          status,
          status === "on_the_way" ? { price, token: crypto.randomUUID().replaceAll("-", "") } : undefined,
        )
      : null;
    if (!tanker) return fail(404, "Request not found.");

    const cost = status === "on_the_way" ? ` for Rs ${price.toLocaleString("en-US")}` : "";
    await store.record(me.name, `Tanker for ${tanker.name}, ${tanker.area}: ${DONE[status]}${cost}`);
    after(() => tellTanker(tanker.id, status));
    return Response.json(tanker);
  } catch (error) {
    console.error(error);
    return fail(500, "The queue could not be updated.");
  }
}
