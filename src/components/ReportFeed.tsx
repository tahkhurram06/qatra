import { STATUS, timeAgo, TYPE_LABEL } from "@/lib/labels";
import type { Report } from "@/lib/types";
import { useT } from "@/lib/i18n";
import Icon from "./Icon";
import { DemoTag, ReopenedTag, StatusBadge, Urgency } from "./Tags";

export default function ReportFeed(props: {
  reports: Report[];
  now: number;
  onSelect: (id: string) => void;
}) {
  const t = useT();
  return (
    <ul className="divide-y divide-ink/10">
      {props.reports.map((report, index) => (
        <li
          key={report.id}
          className="animate-rise"
          style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
        >
          <button
            type="button"
            onClick={() => props.onSelect(report.id)}
            className="-mx-2 flex w-[calc(100%+1rem)] gap-3 rounded-xl px-2 py-3 text-start transition-colors hover:bg-mist"
          >
            <span
              className="flex size-10 shrink-0 items-center justify-center rounded-full"
              style={{
                background: STATUS[report.status].color,
                color: report.status === "in_progress" ? "#072b3f" : "#fff",
              }}
            >
              <Icon name={report.type} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2">
                <span className="font-semibold">{t(TYPE_LABEL[report.type])}</span>
                <span className="shrink-0 text-xs text-ink/65">
                  {timeAgo(report.createdAt, props.now, t)}
                </span>
              </span>
              {report.note && <span dir="auto" className="block truncate text-sm text-ink/75">{report.note}</span>}
              <span className="mt-1.5 flex flex-wrap items-center gap-2">
                <StatusBadge status={report.status} />
                {report.urgency !== null && <Urgency level={report.urgency} />}
                {report.affected > 0 && (
                  <span className="flex items-center gap-1 text-xs font-semibold">
                    <Icon name="people" className="size-3.5" />+{report.affected}
                    <span className="sr-only"> {t("{n} more affected", { n: report.affected })}</span>
                  </span>
                )}
                {report.reopened && <ReopenedTag />}
                {report.isDemo && <DemoTag />}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
