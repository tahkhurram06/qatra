import { STATUS, timeAgo, TYPE_LABEL } from "@/lib/labels";
import type { Report, ReportStatus } from "@/lib/types";
import ConfirmButton from "./ConfirmButton";
import Icon from "./Icon";
import { DemoTag, Urgency } from "./Tags";

const STEPS: { status: ReportStatus; label: string }[] = [
  { status: "new", label: "Reported" },
  { status: "in_progress", label: "Being fixed" },
  { status: "fixed", label: "Fixed" },
];

function Progress({ status }: { status: ReportStatus }) {
  const reached = STEPS.findIndex((step) => step.status === status);
  return (
    <ol className="mt-4 grid grid-cols-3 gap-1.5" aria-label="Progress">
      {STEPS.map((step, index) => (
        <li key={step.status} aria-current={index === reached ? "step" : undefined}>
          <span className="block h-2 overflow-hidden rounded-full bg-ink/12">
            <span
              className="block h-full rounded-full transition-[width] duration-700"
              style={{
                width: index <= reached ? "100%" : 0,
                background: STATUS[status].color,
                transitionDelay: `${index * 200}ms`,
              }}
            />
          </span>
          <span className={`mt-1 block text-xs ${index === reached ? "font-bold" : "text-ink/70"}`}>
            {step.label}
          </span>
        </li>
      ))}
    </ol>
  );
}

function whatsappLink(report: Report) {
  const text = `${TYPE_LABEL[report.type]} reported on Qatra (${STATUS[report.status].label.toLowerCase()}). See it, and add your voice if it affects you too: ${window.location.origin}/?report=${report.id}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** A sheet over the bottom of the screen on phones, part of the side panel on laptops. */
export default function ReportDetails(props: {
  report: Report;
  now: number;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { report } = props;

  return (
    <section
      aria-label="Report details"
      className="fixed inset-x-0 bottom-0 z-[1100] max-h-[58dvh] animate-sheet overflow-y-auto rounded-t-3xl bg-surface p-5 shadow-[0_-8px_30px_rgb(7_43_63/0.25)] lg:static lg:max-h-none lg:animate-rise lg:overflow-visible lg:rounded-none lg:p-0 lg:shadow-none"
    >
      <button
        type="button"
        onClick={props.onClose}
        className="-ml-2 mb-3 flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-accent hover:bg-foam"
      >
        <Icon name="back" className="size-4" />
        All reports
      </button>

      <h2 className="text-2xl font-bold">{TYPE_LABEL[report.type]}</h2>
      <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink/70">
        Reported {timeAgo(report.createdAt, props.now)}
        {report.isDemo && <DemoTag />}
      </p>
      <Progress status={report.status} />

      <div className="mt-4 grid grid-cols-2 gap-2">
        {report.status === "fixed" ? null : <ConfirmButton id={report.id} onDone={props.onChanged} />}
        <a
          href={whatsappLink(report)}
          target="_blank"
          rel="noreferrer"
          className={`btn btn-plain px-3 text-sm ${report.status === "fixed" ? "col-span-2" : ""}`}
        >
          <Icon name="share" className="size-4.5" />
          WhatsApp
        </a>
      </div>
      {report.affected > 0 && (
        <p className="mt-3 flex items-center gap-2 text-sm font-medium" aria-live="polite">
          <Icon name="people" className="size-4.5 text-accent" />
          {report.affected === 1
            ? "1 more person is affected"
            : `${report.affected} more people are affected`}
        </p>
      )}

      {report.hasPhoto && (
        // Already compressed, so the Next.js image optimiser is not needed.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={report.id}
          src={`/api/reports/${report.id}/photo`}
          alt={`Photo of the ${TYPE_LABEL[report.type].toLowerCase()}`}
          className="mt-4 h-44 w-full rounded-xl bg-mist object-contain lg:h-72"
        />
      )}
      {report.note && <p className="mt-4 wrap-break-word">{report.note}</p>}
      {report.urgency !== null && (
        <div className="mt-4 rounded-xl bg-foam p-4 text-sm">
          <Urgency level={report.urgency} />
          <p className="mt-1.5">{report.urgencyReason}</p>
          <p className="mt-1.5 text-xs text-ink/70">Estimated by Gemini from the photo.</p>
        </div>
      )}
    </section>
  );
}
