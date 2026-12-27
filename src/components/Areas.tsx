"use client";

import { scoreAreas } from "@/lib/areas";
import { useT } from "@/lib/i18n";
import { timeAgo } from "@/lib/labels";
import { useReports } from "@/lib/use-reports";
import { DemoTag } from "./Tags";

/** How each part of the city is doing, for anyone to see. */
export default function Areas() {
  const t = useT();
  const { reports, now, failed } = useReports();
  const areas = scoreAreas(reports ?? []);

  function fixTime(hours: number) {
    if (hours < 1) return t("Under an hour");
    if (hours < 48) return t("{n} hours", { n: Math.round(hours) });
    return t("{n} days", { n: Math.round(hours / 24) });
  }

  return (
    <div className="mx-auto max-w-5xl p-4 pb-8 lg:p-8">
      <h1 className="text-3xl font-bold lg:text-4xl">{t("Area scores")}</h1>
      <p className="mt-1 text-ink/75">
        {t("Open problems and how long fixes take, from the reports on the map. Area borders are approximate.")}
      </p>
      {!reports && <p className="mt-6">{t(failed ? "Can't connect. Trying again…" : "Loading…")}</p>}
      {reports?.length === 0 && <p className="mt-6">{t("No reports yet. Be the first to add one.")}</p>}
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {areas.map((area, index) => (
          <li
            key={area.name}
            className="card animate-rise p-4"
            style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
          >
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-lg font-bold">{t(area.name)}</h2>
              {area.includesDemo && <DemoTag />}
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2">
              <div className="flex flex-col-reverse">
                <dt className="text-xs text-ink/70">{t("Open now")}</dt>
                <dd className={`font-display text-3xl font-bold ${area.open ? "text-danger" : ""}`}>{area.open}</dd>
              </div>
              <div className="flex flex-col-reverse">
                <dt className="text-xs text-ink/70">{t("Fixed")}</dt>
                <dd className="font-display text-3xl font-bold">{area.fixed}</dd>
              </div>
            </dl>
            <p className="mt-3 text-sm">
              {t("Average time to fix")}:{" "}
              <strong>{area.fixHours === null ? t("Not known yet") : fixTime(area.fixHours)}</strong>
            </p>
            {area.oldestOpen !== null && (
              <p className="text-sm text-ink/70">
                {t("Longest waiting: {ago}", { ago: timeAgo(area.oldestOpen, now, t) })}
              </p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
