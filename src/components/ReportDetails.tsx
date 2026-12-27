import { useLang, useT, type T } from "@/lib/i18n";
import { useState } from "react";
import { STATUS, timeAgo, TYPE_LABEL } from "@/lib/labels";
import type { Report, ReportStatus } from "@/lib/types";
import ConfirmButton from "./ConfirmButton";
import Icon from "./Icon";
import StillBroken from "./StillBroken";
import { DemoTag, ReopenedTag, Urgency } from "./Tags";

const STEPS: { status: ReportStatus; label: string }[] = [
  { status: "new", label: "Reported" },
  { status: "in_progress", label: "Being fixed" },
  { status: "fixed", label: "Fixed" },
];

function Progress({ status }: { status: ReportStatus }) {
  const t = useT();
  const reached = STEPS.findIndex((step) => step.status === status);
  return (
    <ol className="mt-4 grid grid-cols-3 gap-1.5" aria-label={t("Progress")}>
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
            {t(step.label)}
          </span>
        </li>
      ))}
    </ol>
  );
}

function whatsappLink(report: Report, t: T) {
  const words = t("{type} reported on Qatra ({status}). See it, and add your voice if it affects you too:", {
    type: t(TYPE_LABEL[report.type]),
    status: t(STATUS[report.status].label).toLowerCase(),
  });
  const text = `${words} ${window.location.origin}/?report=${report.id}`;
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
  const t = useT();
  const urdu = useLang() === "ur";
  const reason = (urdu && report.urgencyReasonUr) || report.urgencyReason;
  const fixReason = (urdu && report.fixReasonUr) || report.fixReason;
  const fixed = report.status === "fixed";
  /** This person's tap opened it again. */
  const [reopenedIt, setReopenedIt] = useState(false);
  const photos = [
    report.hasPhoto && { label: "Before", src: `/api/reports/${report.id}/photo` },
    // The time in the address makes a newer photo load instead of a saved one.
    report.hasAfter && { label: "After", src: `/api/reports/${report.id}/photo?after=1&v=${report.fixedAt}` },
  ].filter((photo) => !!photo);

  return (
    <section
      aria-label={t("Report details")}
      className="fixed inset-x-0 bottom-0 z-[1100] max-h-[58dvh] animate-sheet overflow-y-auto rounded-t-3xl bg-surface p-5 shadow-[0_-8px_30px_rgb(7_43_63/0.25)] lg:static lg:max-h-none lg:animate-rise lg:overflow-visible lg:rounded-none lg:p-0 lg:shadow-none"
    >
      <button
        type="button"
        onClick={props.onClose}
        className="-ms-2 mb-3 flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-accent hover:bg-foam"
      >
        <Icon name="back" className="size-4 rtl:-scale-x-100" />
        {t("All reports")}
      </button>

      <h2 className="text-2xl font-bold">{t(TYPE_LABEL[report.type])}</h2>
      <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink/70">
        {t("Reported {ago}", { ago: timeAgo(report.createdAt, props.now, t) })}
        {report.reopened && <ReopenedTag />}
        {report.isDemo && <DemoTag />}
      </p>
      <Progress status={report.status} />

      <div className="mt-4 grid grid-cols-2 gap-2">
        {fixed ? (
          <StillBroken id={report.id} onDone={props.onChanged} onReopened={() => setReopenedIt(true)} />
        ) : (
          <ConfirmButton id={report.id} onDone={props.onChanged} />
        )}
        <a
          href={whatsappLink(report, t)}
          target="_blank"
          rel="noreferrer"
          className="btn btn-plain px-3 text-sm"
        >
          <Icon name="share" className="size-4.5" />
          WhatsApp
        </a>
      </div>
      {reopenedIt && (
        <p role="status" className="mt-3 rounded-xl bg-foam p-3 text-sm font-medium">
          {t("Thank you. It is open again.")}
        </p>
      )}
      {report.affected > 0 && (
        <p className="mt-3 flex items-center gap-2 text-sm font-medium" aria-live="polite">
          <Icon name="people" className="size-4.5 text-accent" />
          {report.affected === 1
            ? t("1 more person is affected")
            : t("{n} more people are affected", { n: report.affected })}
        </p>
      )}

      {/* Photos are already compressed, so the Next.js image optimiser is not needed. */}
      {photos.length > 0 && (
        <div className={`mt-4 grid gap-2 ${photos.length > 1 ? "grid-cols-2" : ""}`}>
          {photos.map((photo) => (
            <figure key={photo.src}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.src}
                alt={t(photo.label === "After" ? "Photo after the repair" : "Photo of the problem")}
                className={`w-full rounded-xl bg-mist object-contain ${photos.length > 1 ? "h-36 lg:h-44" : "h-44 lg:h-72"}`}
              />
              {report.hasAfter && (
                <figcaption className="mt-1 text-center text-xs font-semibold">{t(photo.label)}</figcaption>
              )}
            </figure>
          ))}
        </div>
      )}
      {report.fixOk !== null && (
        <div className="mt-3 rounded-xl bg-foam p-4 text-sm">
          <p className="font-semibold">
            {t(report.fixOk ? "Gemini: the photo looks fixed" : "Gemini: the photo does not look fixed")}
          </p>
          <p dir="auto" className="mt-1">{fixReason}</p>
        </div>
      )}
      {report.note && <p dir="auto" className="mt-4 wrap-break-word">{report.note}</p>}
      {report.urgency !== null && (
        <div className="mt-4 rounded-xl bg-foam p-4 text-sm">
          <Urgency level={report.urgency} />
          <p dir="auto" className="mt-1.5">{reason}</p>
          <p className="mt-1.5 text-xs text-ink/70">{t("Estimated by Gemini from the photo.")}</p>
        </div>
      )}
    </section>
  );
}
