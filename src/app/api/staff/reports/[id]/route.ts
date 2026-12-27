import { after } from "next/server";
import { areaOf } from "@/lib/areas";
import { TYPE_LABEL } from "@/lib/labels";
import { tellNeighbours } from "@/lib/push";
import { MAX_PHOTO_CHARS, PHOTO } from "@/lib/report-rules";
import { signedIn } from "@/lib/staff-auth";
import { getStore } from "@/lib/store";
import { checkFix } from "@/lib/urgency";

export const maxDuration = 60;

const ID = /^[0-9a-f-]{36}$/;
const DONE = { new: "marked new", in_progress: "marked in progress", fixed: "marked fixed, with a photo" };

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

/** Change a report's status (a fix needs a photo), or publish a held report. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/staff/reports/[id]">) {
  const me = await signedIn();
  if (!me) return fail(401, "Please sign in.");

  const { id } = await ctx.params;
  const body = await request.json().catch(() => null);
  const status = body?.status;
  const publish = body?.publish === true;
  if (!publish && status !== "new" && status !== "in_progress" && status !== "fixed") {
    return fail(400, "Unknown status.");
  }
  const photo = typeof body?.photo === "string" ? body.photo : "";
  if (status === "fixed" && (!PHOTO.test(photo) || photo.length > MAX_PHOTO_CHARS)) {
    return fail(400, "Add a photo of the finished work.");
  }

  try {
    const store = getStore();
    const before = ID.test(id) ? await store.getReport(id) : null;
    if (!before) return fail(404, "Report not found.");

    const report = publish
      ? await store.publish(id)
      : status === "fixed"
        ? await store.markFixed(id, photo)
        : await store.setStatus(id, status);
    if (!report) return fail(404, "Report not found.");

    const what = publish ? "published after checking" : DONE[report.status];
    await store.record(me.name, `${TYPE_LABEL[report.type]} in ${areaOf(report)}: ${what}`);
    if (status === "fixed") after(() => checkFix(report, photo));
    if (publish) after(() => tellNeighbours(report, ""));
    return Response.json(report);
  } catch (error) {
    console.error(error);
    return fail(500, "The report could not be updated.");
  }
}
