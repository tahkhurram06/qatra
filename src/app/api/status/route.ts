import { connection } from "next/server";
import { getStore } from "@/lib/store";

// Quick health check: open /api/status to see which database is in use.
export async function GET() {
  await connection();
  try {
    const store = getStore();
    const [reports, tankers] = await Promise.all([
      store.listReports(),
      store.listTankers(),
    ]);
    return Response.json({
      ok: true,
      database: store.kind,
      reports: reports.length,
      tankers: tankers.length,
    });
  } catch (error) {
    console.error(error);
    return Response.json({ ok: false }, { status: 500 });
  }
}
