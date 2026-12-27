"use client";

import { useState } from "react";
import { compressPhoto } from "@/lib/compress-photo";
import { STATUS, timeAgo, TYPE_LABEL } from "@/lib/labels";
import type { Report, ReportStatus } from "@/lib/types";
import Icon from "./Icon";
import { DemoTag, ReopenedTag, Urgency } from "./Tags";

const STATUSES: ReportStatus[] = ["new", "in_progress", "fixed"];
const ORDER: Record<ReportStatus, number> = { new: 0, in_progress: 1, fixed: 2 };

export type ReportChange = { status: ReportStatus; photo?: string } | { publish: true };

function Photo({ src, label }: { src: string; label: string }) {
  return (
    <a href={src} target="_blank" rel="noreferrer" className="block shrink-0 text-center text-xs font-semibold">
      {/* Already compressed, so the Next.js image optimiser is not needed. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={`${label} photo, opens larger`} loading="lazy" className="size-20 rounded-lg bg-mist object-cover" />
      {label}
    </a>
  );
}

export default function StaffReports(props: {
  reports: Report[];
  /** The report opened from Gemini's plan. */
  highlight: string | null;
  now: number;
  busy: boolean;
  onChange: (id: string, change: ReportChange) => void;
}) {
  const [problem, setProblem] = useState("");

  async function fixed(id: string, file: File | undefined) {
    if (!file) return;
    setProblem("");
    try {
      props.onChange(id, { status: "fixed", photo: await compressPhoto(file) });
    } catch {
      setProblem("That photo could not be opened. Try a JPG or PNG.");
    }
  }

  // Held ones need a decision first; then open problems, most urgent, newest.
  const sorted = [...props.reports].sort(
    (a, b) =>
      Number(b.held) - Number(a.held) ||
      ORDER[a.status] - ORDER[b.status] ||
      (b.urgency ?? 0) - (a.urgency ?? 0) ||
      b.affected - a.affected ||
      b.createdAt - a.createdAt,
  );

  if (sorted.length === 0) return <p className="card p-6 text-center text-ink/75">No reports yet.</p>;

  return (
    <>
      {problem && (
        <p role="alert" className="alert mb-3">
          {problem}
        </p>
      )}
      <ul className="grid items-start gap-3 xl:grid-cols-2">
        {sorted.map((report) => (
          <li
            key={report.id}
            id={`report-${report.id}`}
            className={`card p-4 ${props.highlight === report.id ? "outline-3 outline-water" : ""}`}
          >
            {report.held && (
              <div className="mb-3 rounded-xl bg-status-progress p-3 text-sm font-medium text-navy">
                Hidden from the public: Gemini sees no water problem in the photo.
                <button
                  type="button"
                  disabled={props.busy}
                  onClick={() => props.onChange(report.id, { publish: true })}
                  className="ml-2 font-bold underline disabled:opacity-40"
                >
                  It is real, publish it
                </button>
              </div>
            )}
            <div className="flex gap-3">
              {report.hasPhoto ? (
                <Photo src={`/api/reports/${report.id}/photo`} label="Before" />
              ) : (
                <span className="flex size-20 shrink-0 items-center justify-center rounded-lg bg-mist text-accent">
                  <Icon name={report.type} className="size-8" />
                </span>
              )}
              {report.hasAfter && (
                <Photo src={`/api/reports/${report.id}/photo?after=1&v=${report.fixedAt}`} label="After" />
              )}
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold">{TYPE_LABEL[report.type]}</h3>
                <p className="flex flex-wrap items-center gap-2 text-xs text-ink/70">
                  {timeAgo(report.createdAt, props.now)}
                  {report.affected > 0 && <strong>+{report.affected} affected</strong>}
                  {report.reopened && <ReopenedTag />}
                  {report.isDemo && <DemoTag />}
                </p>
                {report.urgency !== null && (
                  <div className="mt-1.5 text-sm">
                    <Urgency level={report.urgency} />
                    <p>Gemini: {report.urgencyReason}</p>
                  </div>
                )}
                {report.note && <p dir="auto" className="mt-1 text-sm wrap-break-word">{report.note}</p>}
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

            {report.status === "fixed" && report.hasAfter && (
              <p
                className={`mt-3 rounded-xl p-3 text-sm ${report.fixOk === false ? "bg-status-new text-white" : "bg-foam"}`}
              >
                {report.fixOk === null
                  ? "Gemini has not compared the photos yet."
                  : `Gemini: ${report.fixOk ? "looks fixed" : "does not look fixed"}. ${report.fixReason}`}
              </p>
            )}
            {report.notFixed > 0 && (
              <p className="mt-3 text-sm font-semibold text-danger">
                {report.notFixed} person nearby says it is still not fixed.
              </p>
            )}

            <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-mist p-1" role="group" aria-label="Status">
              {STATUSES.map((status) => {
                const active = report.status === status;
                const look = `rounded-lg py-2 text-center text-sm font-semibold ${
                  active ? STATUS[status].badge : "hover:bg-surface"
                }`;
                // Marking it fixed means showing it: the button opens the camera.
                return status === "fixed" && !active ? (
                  <label
                    key={status}
                    className={`${look} cursor-pointer has-disabled:opacity-40 has-focus-visible:outline-3 has-focus-visible:outline-water`}
                  >
                    Fixed + photo
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      disabled={props.busy}
                      onChange={(event) => {
                        fixed(report.id, event.target.files?.[0]);
                        event.target.value = "";
                      }}
                      className="sr-only"
                    />
                  </label>
                ) : (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={active}
                    disabled={props.busy || active}
                    onClick={() => props.onChange(report.id, { status })}
                    className={`${look} ${active ? "" : "disabled:opacity-40"}`}
                  >
                    {STATUS[status].label}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
