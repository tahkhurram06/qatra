import { useT } from "@/lib/i18n";
import { STATUS } from "@/lib/labels";
import type { ReportStatus } from "@/lib/types";

export function StatusBadge({ status }: { status: ReportStatus }) {
  const t = useT();
  return (
    <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${STATUS[status].badge}`}>
      {t(STATUS[status].label)}
    </span>
  );
}

export function DemoTag() {
  const t = useT();
  return <span className="rounded-md border border-ink/25 px-1.5 text-xs text-ink/70">{t("Demo data")}</span>;
}

export function ReopenedTag() {
  const t = useT();
  return <span className="rounded-md bg-status-new px-1.5 text-xs font-semibold text-white">{t("Reopened")}</span>;
}

/** Five bars, filled up to Gemini's rating. */
export function Urgency({ level }: { level: number }) {
  const t = useT();
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
      <span className="flex gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <span
            key={n}
            className={`h-3 w-1.5 rounded-sm ${
              n > level ? "bg-ink/15" : level >= 4 ? "bg-status-new" : "bg-status-progress"
            }`}
          />
        ))}
      </span>
      {t("Urgency {level} of 5", { level })}
    </span>
  );
}
