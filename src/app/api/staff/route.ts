import { isStaff } from "@/lib/staff-auth";
import { getStore } from "@/lib/store";

/** Everything staff need, including the private tanker details. */
export async function GET() {
  if (!(await isStaff())) {
    return Response.json({ error: "Please sign in." }, { status: 401 });
  }
  try {
    const store = getStore();
    const [reports, tankers] = await Promise.all([store.listReports(), store.listTankers()]);
    return Response.json({ reports, tankers });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "The data could not be loaded." }, { status: 500 });
  }
}
