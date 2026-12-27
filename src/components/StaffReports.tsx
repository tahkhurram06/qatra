"use client";

import { STATUS, timeAgo, TYPE_LABEL } from "@/lib/labels";
import type { Report, ReportStatus } from "@/lib/types";
import Icon from "./Icon";
import { DemoTag, Urgency } from "./Tags";

const STATUSES: ReportStatus[] = ["new", "in_progress", "fixed"];
const ORDER: Record<ReportStatus, number> = { new: 0, in_progress: 1, fixed: 2 };

export default function StaffReports(props: {
  reports: Report[];
  /** The report opened from Gemini's plan. */
  highlight: string | null;
  now: number;
  busy: boolean;
  onChange: (id: string, status: ReportStatus) => void;
}) {
  // Open problems first, then the most urgent, then the newest.
  const sorted = [...props.reports].sort(
    (a, b) =>
      ORDER[a.status] - ORDER[b.status] ||
      (b.urgency ?? 0) - (a.urgency ?? 0) ||
      b.affected - a.affected ||
      b.createdAt - a.createdAt,
  );

  if (sorted.length === 0) return <p className="card p-6 text-center text-ink/75">No reports yet.</p>;

  return (
    <ul className="grid items-start gap-3 xl:grid-cols-2">
      {sorted.map((report) => (
        <li
          key={report.id}
          id={`report-${report.id}`}
          className={`card p-4 ${props.highlight === report.id ? "outline-3 outline-water" : ""}`}
        >
          <div className="flex gap-3">
            {report.hasPhoto ? (
              <a href={`/api/reports/${report.id}/photo`} target="_blank" rel="noreferrer" className="shrink-0">
                {/* Already compressed, so the Next.js image optimiser is not needed. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/reports/${report.id}/photo`}
                  alt={`Open photo of the ${TYPE_LABEL[report.type].toLowerCase()}`}
                  loading="lazy"
                  className="size-20 rounded-lg bg-mist object-cover"
                />
              </a>
            ) : (
              <span className="flex size-20 shrink-0 items-center justify-center rounded-lg bg-mist text-accent">
                <Icon name={report.type} className="size-8" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold">{TYPE_LABEL[report.type]}</h3>
              <p className="flex flex-wrap items-center gap-2 text-xs text-ink/70">
                {timeAgo(report.createdAt, props.now)}
                {report.affected > 0 && <strong>+{report.affected} affected</strong>}
                {report.isDemo && <DemoTag />}
              </p>
              {report.urgency !== null && (
                <div className="mt-1.5 text-sm">
                  <Urgency level={report.urgency} />
                  <p>Gemini: {report.urgencyReason}</p>
                </div>
              )}
              {report.note && <p className="mt-1 text-sm wrap-break-word">{report.note}</p>}
              <a
                href={`https://www.openstreetmap.org/?mlat=${report.lat}&mlon=${report.lng}#map=17/${report.lat}/${report.lng}`}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-accent underline"
              >
                <Icon name="pin" className="size-4" />
                Open location
              </a>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-mist p-1" role="group" aria-label="Status">
            {STATUSES.map((status) => {
              const active = report.status === status;
              return (
                <button
                  key={status}
                  type="button"
                  aria-pressed={active}
                  disabled={props.busy || active}
                  onClick={() => props.onChange(report.id, status)}
                  className={`rounded-lg py-2 text-sm font-semibold ${
                    active ? STATUS[status].badge : "hover:bg-surface disabled:opacity-40"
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
