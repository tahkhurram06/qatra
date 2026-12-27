"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRef, useState } from "react";
import { compressPhoto } from "@/lib/compress-photo";
import { distance } from "@/lib/geo";
import { useT } from "@/lib/i18n";
import { timeAgo, TYPE_LABEL } from "@/lib/labels";
import { sendOrSave } from "@/lib/outbox";
import { isInKarachi, MAX_NOTE } from "@/lib/report-rules";
import type { ReportType } from "@/lib/types";
import { confirmReport } from "@/lib/use-confirmed";
import { useOnline } from "@/lib/use-online";
import { useReports } from "@/lib/use-reports";
import Icon from "./Icon";
import type { Point } from "./LocationPicker";
import VoiceButton from "./VoiceButton";

// Leaflet needs the browser, so it is not rendered on the server.
const LocationPicker = dynamic(() => import("./LocationPicker"), {
  ssr: false,
  loading: () => <div className="h-60 rounded-xl bg-water/10 lg:h-96" />,
});

/** Reports of the same kind this close are probably the same problem. */
const SAME_PLACE_M = 150;
/** Laptops without GPS can be kilometres off. */
const ROUGH_M = 300;

const TYPES: { value: ReportType; label: string; hint: string }[] = [
  { value: "flood", label: "Flooded street", hint: "Rain or drain water on the road" },
  { value: "leak", label: "Water leak", hint: "Broken pipe, valve or line" },
];

export default function ReportForm() {
  const t = useT();
  const [type, setType] = useState<ReportType | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [point, setPoint] = useState<Point | null>(null);
  const [locating, setLocating] = useState(false);
  // Kept in English with its value apart, so it follows the chosen language.
  const [location, setLocation] = useState<{ text: string; off?: number }>({ text: "" });
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  /** The new report, or the existing one that was confirmed instead. */
  const [sent, setSent] = useState<{ id: string; how: "sent" | "confirmed" | "saved" } | null>(null);
  const online = useOnline();
  const { reports, now } = useReports();
  const [error, setError] = useState("");
  // Lets a tap on the map overrule a GPS answer that arrives later.
  const gpsRequest = useRef(0);

  async function choosePhoto(file: File | undefined) {
    if (!file) return;
    setError("");
    setPreparing(true);
    try {
      setPhoto(await compressPhoto(file));
    } catch {
      setPhoto(null);
      setError("That photo could not be opened. Try a JPG or PNG.");
    } finally {
      setPreparing(false);
    }
  }

  const nearby =
    type && point
      ? (reports ?? [])
          .filter((r) => r.type === type && r.status !== "fixed")
          .map((report) => ({ report, metres: distance(point, report) }))
          .filter((r) => r.metres <= SAME_PLACE_M)
          .sort((a, b) => a.metres - b.metres)[0]
      : undefined;

  async function confirmNearby(id: string) {
    setSending(true);
    const problem = await confirmReport(id);
    setError(problem ?? "");
    if (!problem) setSent({ id, how: "confirmed" });
    setSending(false);
  }

  function choosePoint(next: Point, accuracy = 0) {
    if (!isInKarachi(next.lat, next.lng)) {
      setLocation({ text: "That spot is outside Karachi. Tap the right place on the map." });
      return;
    }
    setPoint(next);
    setLocation(
      accuracy > ROUGH_M
        ? { text: "This is a rough guess: it could be {off} off. Tap the exact spot on the map.", off: accuracy }
        : { text: "Pin set. Tap the map to move it." },
    );
  }

  function tapMap(next: Point) {
    gpsRequest.current++;
    setLocating(false);
    choosePoint(next);
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setLocation({ text: "This browser can't share location. Tap your spot on the map." });
      return;
    }
    const request = ++gpsRequest.current;
    setLocating(true);
    setLocation({ text: "" });
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (request !== gpsRequest.current) return;
        setLocating(false);
        choosePoint({ lat: coords.latitude, lng: coords.longitude }, coords.accuracy);
      },
      () => {
        if (request !== gpsRequest.current) return;
        setLocating(false);
        setLocation({ text: "Couldn't get your location. Tap your spot on the map." });
      },
      // Without internet, a phone takes longer to find itself.
      { enableHighAccuracy: true, timeout: 25_000 },
    );
  }

  async function submit(event: React.SyntheticEvent) {
    event.preventDefault();
    if (!type || !photo || !point || sending) return;
    setSending(true);
    setError("");
    const id = crypto.randomUUID();
    try {
      const result = await sendOrSave({
        id,
        type,
        photo,
        note,
        lat: point.lat,
        lng: point.lng,
        takenAt: Date.now(),
      });
      if (result.status === "rejected") setError(result.error);
      else setSent({ id, how: result.status });
    } catch {
      setError("No connection, and this phone could not save the report. Send again later.");
    } finally {
      setSending(false);
    }
  }

  function heard(words: string, kind: ReportType | null) {
    setNote((before) => [before, words].filter(Boolean).join(" ").slice(0, MAX_NOTE));
    if (kind) setType((chosen) => chosen ?? kind);
  }

  function reset() {
    setType(null);
    setPhoto(null);
    setPoint(null);
    setLocation({ text: "" });
    setNote("");
    setSent(null);
  }

  if (sent) {
    return (
      <section className="mx-auto max-w-md p-4 pt-10 lg:pt-20" role="status">
        <div className="card p-8 text-center">
          <div className="relative mx-auto h-32 w-28" aria-hidden="true">
            <span className="success-ring absolute inset-x-0 bottom-0 h-10 rounded-[50%] border-3 border-water" />
            <svg viewBox="0 0 24 24" className="success-drop absolute inset-0 m-auto size-28">
              <path d="M12 2c4 4.800 7 8.800 7 12.500a7 7 0 0 1-14 0C5 10.800 8 6.800 12 2Z" className="fill-water" />
              <path
                d="m8.800 14.500 2.400 2.400 4.200-4.600"
                className="animate-draw fill-none stroke-white"
                strokeWidth="1.800"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="24"
              />
            </svg>
          </div>
          <h1 className="mt-4 text-3xl font-bold">
            {sent.how === "confirmed" && t("You're counted")}
            {sent.how === "sent" && t("Report sent")}
            {sent.how === "saved" && t("Saved on your phone")}
          </h1>
          <p className="mt-2 text-ink/75">
            {sent.how === "confirmed" && t("Staff can now see that this problem affects more people.")}
            {sent.how === "sent" &&
              t("It is on the map as a new report. Gemini's urgency rating usually appears there within a few seconds.") +
                " " +
                t("If Gemini sees no water problem in the photo, staff check it before it stays up.")}
            {sent.how === "saved" &&
              t("It has not been sent yet. It sends by itself when the internet returns, while Qatra is open. If you close Qatra, open it again later.")}
          </p>
          <Link
            href={sent.how === "saved" ? "/" : `/?report=${sent.id}`}
            className="btn btn-main mt-6 w-full"
          >
            {t(sent.how === "saved" ? "Back to the map" : "See it on the map")}
          </Link>
          <button type="button" onClick={reset} className="btn btn-plain mt-2 w-full">
            {t("Report another")}
          </button>
        </div>
      </section>
    );
  }

  const missing = [!type && t("problem type"), !photo && t("photo"), !point && t("location")]
    .filter(Boolean)
    .join(t(", "));
  const off = location.off ?? 0;
  const locationMessage =
    location.text &&
    t(location.text, {
      off: off < 1000 ? t("{n} m", { n: Math.round(off / 100) * 100 }) : t("{n} km", { n: Math.round(off / 1000) }),
    });

  return (
    <form onSubmit={submit} className="mx-auto max-w-5xl p-4 pb-8 lg:p-8">
      <h1 className="text-3xl font-bold lg:text-4xl">{t("Report a problem")}</h1>
      <p className="mt-1 text-ink/75">{t("Three things: what it is, a photo, and where.")}</p>

      <div className="mt-6 grid items-start gap-4 lg:grid-cols-2 lg:gap-6">
        <div className="card space-y-6 p-5 lg:p-6">
          <fieldset>
            <legend className="mb-2 font-semibold">{t("What is it?")}</legend>
            <div className="grid grid-cols-2 gap-3">
              {TYPES.map((option) => (
                <label key={option.value} className="choice p-4">
                  <input
                    type="radio"
                    name="type"
                    value={option.value}
                    checked={type === option.value}
                    onChange={() => setType(option.value)}
                    className="sr-only"
                  />
                  <Icon name={option.value} className="mx-auto size-9 text-accent" />
                  <span className="mt-2 block font-semibold">{t(option.label)}</span>
                  <span className="block text-xs font-normal text-ink/70">{t(option.hint)}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <h2 className="mb-2 font-sans text-base font-semibold tracking-normal">{t("Photo")}</h2>
            <label className="flex min-h-44 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-ink/25 bg-mist transition-colors hover:border-accent has-focus-visible:outline-3 has-focus-visible:outline-water">
              {photo && !preparing ? (
                // A local preview, so the Next.js image optimiser is not needed.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo} alt={t("Your photo")} className="max-h-72 w-full object-contain" />
              ) : (
                <span className="flex flex-col items-center gap-2 p-4 font-medium">
                  <Icon name="camera" className="size-9 text-accent" />
                  {t(preparing ? "Preparing photo…" : "Take or choose a photo")}
                </span>
              )}
              <input
                type="file"
                accept="image/*"
                disabled={preparing}
                onChange={(event) => {
                  choosePhoto(event.target.files?.[0]);
                  event.target.value = "";
                }}
                className="sr-only"
              />
            </label>
            <p className="mt-1.5 text-xs text-ink/70">
              {photo && t("Tap the photo to change it.") + " "}
              {t("Google Gemini checks the photo to rate how urgent it is.")}
            </p>
          </div>

          <label className="block font-semibold">
            {t("Details")} <span className="text-sm font-normal text-ink/70">{t("(optional)")}</span>
            <textarea
              dir="auto"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={MAX_NOTE}
              rows={3}
              placeholder={t("For example: knee-deep water near the main gate")}
              className="field"
            />
          </label>
          <VoiceButton onHeard={heard} />
        </div>

        <div className="card p-5 lg:p-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="font-sans text-base font-semibold tracking-normal">{t("Where is it?")}</h2>
            <button
              type="button"
              onClick={useMyLocation}
              disabled={locating}
              className="btn btn-plain px-4 py-2 text-sm"
            >
              <Icon name="pin" className="size-4.5" />
              {t(locating ? "Finding you…" : "Use my location")}
            </button>
          </div>
          <LocationPicker point={point} onPick={tapMap} />
          {!online && (
            <p className="mt-1.5 text-xs font-semibold">
              {t('The map picture may be blank offline. "Use my location" still works.')}
            </p>
          )}
          <p className="mt-1.5 text-xs text-ink/70" aria-live="polite">
            {locationMessage || t("Or tap the spot on the map.")}
          </p>

          {nearby && (
            <div className="mt-4 animate-rise rounded-xl bg-foam p-4" role="status">
              <p className="font-semibold">
                {t("{type} already reported {m} m away", {
                  type: t(TYPE_LABEL[nearby.report.type]),
                  m: Math.max(10, Math.round(nearby.metres / 10) * 10),
                })}
              </p>
              <p className="text-sm">
                {timeAgo(nearby.report.createdAt, now, t)}
                {nearby.report.isDemo && " " + t("(demo data)")}
                {nearby.report.note && `: "${nearby.report.note}"`}
              </p>
              <button
                type="button"
                onClick={() => confirmNearby(nearby.report.id)}
                disabled={sending}
                className="btn btn-plain mt-3 px-4 py-2 text-sm"
              >
                <Icon name="people" className="size-4.5" />
                {t("It's the same one, count me in")}
              </button>
            </div>
          )}
          {error && (
            <p role="alert" className="alert mt-4">
              {t(error)}
            </p>
          )}
          <button
            type="submit"
            disabled={!!missing || sending || preparing}
            className="btn btn-main mt-5 w-full py-3.5 text-lg"
          >
            {t(sending ? "Sending…" : "Send report")}
          </button>
          {missing && (
            <p className="mt-2 text-center text-sm text-ink/70">{t("Still needed: {list}", { list: missing })}</p>
          )}
        </div>
      </div>
    </form>
  );
}
