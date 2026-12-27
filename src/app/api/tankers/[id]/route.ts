import { getStore } from "@/lib/store";
import type { TankerTicket } from "@/lib/types";

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

/** The queue is oldest first, so position is the place among those waiting. */
async function findTicket(id: string): Promise<TankerTicket | null> {
  const tankers = await getStore().listTankers();
  const tanker = tankers.find((t) => t.id === id);
  if (!tanker) return null;

  const place = tankers.filter((t) => t.status === "waiting").indexOf(tanker);
  return {
    id: tanker.id,
    status: tanker.status,
    area: tanker.area,
    gallons: tanker.gallons,
    createdAt: tanker.createdAt,
    position: place === -1 ? null : place + 1,
    price: tanker.price,
    home: tanker.lat !== null && tanker.lng !== null ? { lat: tanker.lat, lng: tanker.lng } : null,
    // The truck is shown only while it is coming.
    truck:
      tanker.status === "on_the_way" && tanker.driverLat !== null && tanker.driverLng !== null
        ? { lat: tanker.driverLat, lng: tanker.driverLng, at: tanker.driverAt! }
        : null,
  };
}

export async function GET(_request: Request, ctx: RouteContext<"/api/tankers/[id]">) {
  const { id } = await ctx.params;
  try {
    const ticket = await findTicket(id);
    return ticket ? Response.json(ticket) : fail(404, "Request not found.");
  } catch (error) {
    console.error(error);
    return fail(500, "The queue could not be loaded.");
  }
}

/** Cancel. Only someone holding the private ticket id can do this. */
export async function DELETE(_request: Request, ctx: RouteContext<"/api/tankers/[id]">) {
  const { id } = await ctx.params;
  try {
    const ticket = await findTicket(id);
    if (!ticket) return fail(404, "Request not found.");
    if (ticket.status !== "waiting") return fail(409, "This request is no longer waiting.");
    await getStore().updateTanker(id, "cancelled");
    return Response.json({ ...ticket, status: "cancelled", position: null });
  } catch (error) {
    console.error(error);
    return fail(500, "The request could not be cancelled.");
  }
}
