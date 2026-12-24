import { STATUS, timeAgo, TYPE_LABEL } from "@/lib/labels";
import type { Report } from "@/lib/types";

export default function ReportDetails(props: {
  report: Report;
  now: number;
  onClose: () => void;
}) {
  const { report } = props;
  const status = STATUS[report.status];

  return (
    <section
      aria-label="Report details"
      className="absolute inset-x-0 bottom-0 z-[1000] mx-auto max-h-[75%] max-w-md overflow-y-auto rounded-t-2xl bg-white p-4 shadow-[0_-4px_20px_rgba(19,36,92,0.25)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">{TYPE_LABEL[report.type]}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-navy/60">
            <span className={`rounded-full px-2.5 py-0.5 font-semibold ${status.badge}`}>
              {status.label}
            </span>
            Reported {timeAgo(report.createdAt, props.now)}
            {report.isDemo && (
              <span className="rounded-full border border-navy/30 px-2 text-xs">Demo data</span>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={props.onClose}
          aria-label="Close"
          className="size-9 shrink-0 rounded-full bg-mist text-xl leading-none"
        >
          ×
        </button>
      </div>

      {report.urgency !== null && (
        <p className="mt-3 rounded-xl bg-mist p-3 text-sm">
          <strong>Urgency {report.urgency} of 5.</strong> {report.urgencyReason}
          <span className="mt-1 block text-xs text-navy/60">Estimated by Gemini from the photo.</span>
        </p>
      )}
      {report.note && <p className="mt-3 wrap-break-word">{report.note}</p>}
      {report.hasPhoto && (
        // Already compressed, so the Next.js image optimiser is not needed.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={report.id}
          src={`/api/reports/${report.id}/photo`}
          alt={`Photo of the ${TYPE_LABEL[report.type].toLowerCase()}`}
          className="mt-3 h-56 w-full rounded-xl bg-mist object-contain"
        />
      )}
    </section>
  );
}
