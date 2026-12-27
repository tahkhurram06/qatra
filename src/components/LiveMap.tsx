"use client";

import dynamic from "next/dynamic";
import { useRef, useState, useSyncExternalStore } from "react";
import { findFloodWarnings } from "@/lib/flood-warnings";
import { useT } from "@/lib/i18n";
import { STATUS, timeAgo } from "@/lib/labels";
import type { RainOutlook } from "@/lib/rain";
import type { ReportStatus, ReportType } from "@/lib/types";
import { usePoll } from "@/lib/use-poll";
import { useReports } from "@/lib/use-reports";
import CountUp from "./CountUp";
import Hero from "./Hero";
import HomeAlerts from "./HomeAlerts";
import Icon from "./Icon";
import RainCard from "./RainCard";
import ReportDetails from "./ReportDetails";
import ReportFeed from "./ReportFeed";
import type { Focus } from "./ReportMap";

// Leaflet needs the browser, so it is not rendered on the server.
const ReportMap = dynamic(() => import("./ReportMap"), {
  ssr: false,
  loading: () => <div className="h-full bg-water/10" />,
});

const STATUSES: ReportStatus[] = ["new", "in_progress", "fixed"];
const TYPES: { value: ReportType | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "flood", label: "Floods" },
  { value: "leak", label: "Leaks" },
];

/** The report in a shared link, such as /?report=123. */
const linkedReport = () => new URLSearchParams(window.location.search).get("report");
const never = () => () => {};

export default function LiveMap() {
  const t = useT();
  const { reports, now, failed, refresh } = useReports();
  const { data: rain } = usePoll<RainOutlook>("/api/rain", 15 * 60_000);
  const linkedId = useSyncExternalStore(never, linkedReport, () => null);
  const [status, setStatus] = useState<ReportStatus | null>(null);
  const [type, setType] = useState<ReportType | "all">("all");
  // undefined until something is chosen or closed, so a shared link can open first.
  const [chosenId, setSelectedId] = useState<string | null | undefined>(undefined);
  const selectedId = chosenId === undefined ? linkedId : chosenId;
  const [focus, setFocus] = useState<Focus | null>(null);
  const [nextWarning, setNextWarning] = useState(0);
  const mapBox = useRef<HTMLDivElement>(null);

  const ofType = (reports ?? []).filter((r) => type === "all" || r.type === type);
  const shown = ofType.filter((r) => !status || r.status === status);
  const selected = reports?.find((r) => r.id === selectedId) ?? null;

  const warnings = findFloodWarnings(reports ?? [], now);
  const warning = warnings[nextWarning % warnings.length];

  // Each tap goes to the next warned area, with nothing filtered out.
  function showWarning() {
    setFocus({ lat: warning.lat, lng: warning.lng });
    setNextWarning((n) => n + 1);
    setStatus(null);
    setType("all");
    setSelectedId(null);
  }

  // On phones the list is below the map, so bring the map back into view.
  function selectFromList(id: string) {
    setSelectedId(id);
    mapBox.current?.scrollIntoView({ block: "nearest" });
  }

  let message = "";
  if (failed) message = "Can't refresh. Trying again…";
  else if (!reports) message = "Loading reports…";
  else if (reports.length === 0) message = "No reports yet. Be the first to add one.";
  else if (shown.length === 0) message = "No reports match these filters.";

  return (
    <div className="lg:grid lg:h-full lg:grid-cols-[26rem_minmax(0,1fr)]">
      <div ref={mapBox} className="relative isolate h-[46dvh] lg:order-2 lg:h-auto">
        <div className="absolute inset-0">
          <ReportMap
            reports={shown}
            warnings={warnings}
            focus={focus}
            selected={selected}
            onSelect={setSelectedId}
          />
        </div>
        <div aria-live="polite" className="absolute inset-x-3 top-3 z-[1000] lg:inset-x-auto lg:left-5 lg:top-5 lg:w-96">
          {warning && (
            <button
              type="button"
              onClick={showWarning}
              className="flex w-full animate-rise items-center gap-3 rounded-2xl bg-status-new p-3 text-start text-white shadow-lg transition-transform hover:-translate-y-0.5"
            >
              <span className="relative flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/20">
                <span className="absolute inset-0 animate-ring rounded-xl border-2 border-white" aria-hidden="true" />
                <Icon name="alert" className="size-6" />
              </span>
              <span>
                <span className="block font-bold">
                  {warnings.length > 1 ? t("Flood warning in {n} areas", { n: warnings.length }) : t("Flood warning")}
                </span>
                <span className="block text-sm">
                  {t("{n} flood reports close together, latest {ago}", {
                    n: warning.count,
                    ago: timeAgo(warning.latest, now, t),
                  })}
                  {warning.includesDemo && " " + t("(demo data)")}. {t("Tap to see the area.")}
                </span>
              </span>
            </button>
          )}
        </div>
      </div>

      <div className="relative z-10 -mt-5 rounded-t-3xl bg-surface p-5 lg:mt-0 lg:overflow-y-auto lg:rounded-none lg:p-6 lg:shadow-[4px_0_24px_rgb(7_43_63/0.1)]">
        {selected && (
          <ReportDetails
            key={selected.id}
            report={selected}
            now={now}
            onClose={() => setSelectedId(null)}
            onChanged={refresh}
          />
        )}

        <div className={selected ? "lg:hidden" : ""}>
          <Hero raining={!!rain && rain.level !== "none"} />
          {rain && <RainCard rain={rain} />}
          <HomeAlerts />

          <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label={t("Filter by status")}>
            {STATUSES.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={status === value}
                onClick={() => setStatus(status === value ? null : value)}
                className={`rounded-xl border p-3 text-start transition-colors ${
                  status === value ? "border-accent bg-foam" : "border-ink/15 hover:border-ink/40"
                }`}
              >
                <span className="block font-display text-3xl font-bold leading-none">
                  <CountUp value={ofType.filter((r) => r.status === value).length} />
                </span>
                <span className="mt-1.5 flex items-center gap-1.5 whitespace-nowrap text-xs font-medium">
                  <span className="size-2.5 rounded-full" style={{ background: STATUS[value].color }} />
                  {t(STATUS[value].label)}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-xl font-bold">
              {t("Latest reports")}
              {reports && !failed && (
                <span className="relative size-2.5 rounded-full bg-status-fixed" title={t("Updates on its own")}>
                  <span className="absolute inset-0 animate-ping rounded-full bg-status-fixed" />
                </span>
              )}
            </h2>
            <div className="flex rounded-lg bg-mist p-1" role="group" aria-label={t("Filter by type")}>
              {TYPES.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={type === option.value}
                  onClick={() => setType(option.value)}
                  className={`rounded-md px-3 py-1 text-sm font-medium ${
                    type === option.value ? "bg-surface shadow-sm" : "text-ink/70 hover:text-ink"
                  }`}
                >
                  {t(option.label)}
                </button>
              ))}
            </div>
          </div>
          {message && (
            <p role="status" className="mt-3 rounded-xl bg-mist p-3 text-sm">
              {t(message)}
            </p>
          )}
          <div className="mt-2">
            <ReportFeed reports={shown} now={now} onSelect={selectFromList} />
          </div>
        </div>
      </div>
    </div>
  );
}
