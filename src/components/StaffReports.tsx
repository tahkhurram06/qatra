"use client";

import { STATUS, timeAgo, TYPE_LABEL } from "@/lib/labels";
import type { Report, ReportStatus } from "@/lib/types";

const STATUSES: ReportStatus[] = ["new", "in_progress", "fixed"];
const ORDER: Record<ReportStatus, number> = { new: 0, in_progress: 1, fixed: 2 };

export default function StaffReports(props: {
  reports: Report[];
  now: number;
  busy: boolean;
  onChange: (id: string, status: ReportStatus) => void;
}) {
  // Open problems first, then the most urgent, then the newest.
  const sorted = [...props.reports].sort(
    (a, b) =>
      ORDER[a.status] - ORDER[b.status] ||
      (b.urgency ?? 0) - (a.urgency ?? 0) ||
      b.createdAt - a.createdAt,
  );

  if (sorted.length === 0) return <p className="p-4 text-center text-navy/60">No reports yet.</p>;

  return (
    <ul className="space-y-3">
      {sorted.map((report) => (
        <li key={report.id} className="rounded-xl bg-white p-3 shadow-sm">
          <div className="flex gap-3">
            {report.hasPhoto && (
              <a href={`/api/reports/${report.id}/photo`} target="_blank" rel="noreferrer">
                {/* Already compressed, so the Next.js image optimiser is not needed. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/reports/${report.id}/photo`}
                  alt={`Open photo of the ${TYPE_LABEL[report.type].toLowerCase()}`}
                  loading="lazy"
                  className="size-20 rounded-lg bg-mist object-cover"
                />
              </a>
            )}
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold">{TYPE_LABEL[report.type]}</h3>
              <p className="text-xs text-navy/60">
                {timeAgo(report.createdAt, props.now)}
                {report.isDemo && " · Demo data"}
              </p>
              {report.urgency !== null && (
                <p className="mt-1 text-sm">
                  <strong>Urgency {report.urgency} of 5</strong> (Gemini): {report.urgencyReason}
                </p>
              )}
              {report.note && <p className="mt-1 text-sm wrap-break-word">{report.note}</p>}
              <a
                href={`https://www.openstreetmap.org/?mlat=${report.lat}&mlon=${report.lng}#map=17/${report.lat}/${report.lng}`}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-block text-sm underline"
              >
                Open location
              </a>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-1" role="group" aria-label="Status">
            {STATUSES.map((status) => {
              const active = report.status === status;
              return (
                <button
                  key={status}
                  type="button"
                  aria-pressed={active}
                  disabled={props.busy || active}
                  onClick={() => props.onChange(report.id, status)}
                  className={`rounded-full py-2 text-sm font-semibold ${
                    active ? STATUS[status].badge : "border border-navy/20 disabled:opacity-40"
                  }`}
                >
                  {STATUS[status].label}
                </button>
              );
            })}
          </div>
        </li>
      ))}
    </ul>
  );
}
