import { signedIn } from "@/lib/staff-auth";
import { getStore } from "@/lib/store";

/** Everything staff need, including the private tanker details. */
export async function GET() {
  try {
    const me = await signedIn();
    if (!me) return Response.json({ error: "Please sign in." }, { status: 401 });
    const store = getStore();
    const [reports, tankers, history, team] = await Promise.all([
      store.listReports(),
      store.listTankers(),
      store.history(50),
      me.admin ? store.listStaff() : [],
    ]);
    return Response.json({ me, reports, tankers, history, team });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "The data could not be loaded." }, { status: 500 });
  }
}
