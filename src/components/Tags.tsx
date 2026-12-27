import { STATUS } from "@/lib/labels";
import type { ReportStatus } from "@/lib/types";

export function StatusBadge({ status }: { status: ReportStatus }) {
  return (
    <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${STATUS[status].badge}`}>
      {STATUS[status].label}
    </span>
  );
}

export function DemoTag() {
  return <span className="rounded-md border border-ink/25 px-1.5 text-xs text-ink/70">Demo data</span>;
}

/** Five bars, filled up to Gemini's rating. */
export function Urgency({ level }: { level: number }) {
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
      Urgency {level} of 5
    </span>
  );
}
