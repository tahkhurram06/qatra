"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { findFloodWarnings } from "@/lib/flood-warnings";
import { STATUS, timeAgo } from "@/lib/labels";
import type { ReportStatus, ReportType } from "@/lib/types";
import { useReports } from "@/lib/use-reports";
import ReportDetails from "./ReportDetails";
import type { Focus } from "./ReportMap";

// Leaflet needs the browser, so it is not rendered on the server.
const ReportMap = dynamic(() => import("./ReportMap"), {
  ssr: false,
  loading: () => <div className="h-full bg-water/10" />,
});

const STATUSES: (ReportStatus | "all")[] = ["all", "new", "in_progress", "fixed"];
const TYPES: { value: ReportType | "all"; label: string }[] = [
  { value: "all", label: "All types" },
  { value: "flood", label: "Floods" },
  { value: "leak", label: "Leaks" },
];

const chip = (active: boolean) =>
  `flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-sm ${
    active ? "border-navy bg-navy text-white" : "border-navy/20 bg-white"
  }`;

export default function LiveMap() {
  const { reports, now, failed } = useReports();
  const [status, setStatus] = useState<ReportStatus | "all">("all");
  const [type, setType] = useState<ReportType | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focus, setFocus] = useState<Focus | null>(null);
  const [nextWarning, setNextWarning] = useState(0);

  const ofType = (reports ?? []).filter((r) => type === "all" || r.type === type);
  const shown = ofType.filter((r) => status === "all" || r.status === status);
  const selected = reports?.find((r) => r.id === selectedId) ?? null;

  const warnings = findFloodWarnings(reports ?? [], now);
  const warning = warnings[nextWarning % warnings.length];

  // Each tap goes to the next warned area, with nothing filtered out.
  function showWarning() {
    setFocus({ lat: warning.lat, lng: warning.lng });
    setNextWarning((n) => n + 1);
    setStatus("all");
    setType("all");
    setSelectedId(null);
  }

  let message = "";
  if (failed) message = "Can't refresh. Trying again…";
  else if (!reports) message = "Loading reports…";
  else if (reports.length === 0) message = "No reports yet";
  else if (shown.length === 0) message = "No reports match these filters";

  return (
    <div className="flex h-full flex-col">
      <div aria-live="polite">
        {warning && (
          <button
            type="button"
            onClick={showWarning}
            className="block w-full bg-status-new px-4 py-2 text-left text-white"
          >
            <span className="block font-bold">
              ⚠ Flood warning{warnings.length > 1 && ` in ${warnings.length} areas`}
            </span>
            <span className="block text-sm">
              {warning.count} flood reports close together, latest {timeAgo(warning.latest, now)}
              {warning.includesDemo && " (demo data)"}. Tap to see the area.
            </span>
          </button>
        )}
      </div>
      <div className="space-y-2 bg-white px-2 py-2">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
          {STATUSES.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={status === value}
              onClick={() => setStatus(value)}
              className={chip(status === value)}
            >
              {value !== "all" && (
                <span
                  className="size-2.5 rounded-full"
                  style={{ background: STATUS[value].color }}
                />
              )}
              {value === "all" ? "All" : STATUS[value].label}
              <span className="opacity-60">
                {value === "all" ? ofType.length : ofType.filter((r) => r.status === value).length}
              </span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by type">
          {TYPES.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={type === option.value}
              onClick={() => setType(option.value)}
              className={chip(type === option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative isolate min-h-0 flex-1">
        <div className="absolute inset-0">
          <ReportMap
            reports={shown}
            warnings={warnings}
            focus={focus}
            selected={selected}
            onSelect={setSelectedId}
          />
        </div>

        {message && (
          <p
            role="status"
            className="absolute left-1/2 top-3 z-[1000] -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-4 py-1.5 text-sm shadow"
          >
            {message}
          </p>
        )}

        {selected ? (
          <ReportDetails report={selected} now={now} onClose={() => setSelectedId(null)} />
        ) : (
          <Link
            href="/report"
            className="absolute bottom-7 left-1/2 z-[1000] -translate-x-1/2 whitespace-nowrap rounded-full bg-navy px-6 py-3 font-semibold text-white shadow-lg"
          >
            Report a problem
          </Link>
        )}
      </div>
    </div>
  );
}
