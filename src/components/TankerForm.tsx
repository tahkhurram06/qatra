"use client";

import { useState } from "react";
import {
  AREAS,
  GALLONS,
  MAX_ADDRESS,
  MAX_AREA,
  MAX_NAME,
  normalizePhone,
} from "@/lib/tanker-rules";
import { usePoll } from "@/lib/use-poll";
import { saveTicket } from "@/lib/use-ticket";
import { isInKarachi } from "@/lib/report-rules";
import type { Point } from "@/lib/types";
import { useT } from "@/lib/i18n";
import Icon from "./Icon";

const STEPS = [
  "Fill in the form to join the queue.",
  "See your place move up on this page.",
  "Staff call your number and send the tanker.",
];

export default function TankerForm() {
  const t = useT();
  const queue = usePoll<{ waiting: number }>("/api/tankers");
  const [gallons, setGallons] = useState(GALLONS[0]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [home, setHome] = useState<Point | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");

  function shareLocation() {
    setLocating(true);
    const done = (point: Point | null, message: string) => {
      setHome(point);
      setLocationMessage(message);
      setLocating(false);
    };
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        isInKarachi(coords.latitude, coords.longitude)
          ? done({ lat: coords.latitude, lng: coords.longitude }, "Location added.")
          : done(null, "Your location is outside Karachi."),
      () => done(null, "Couldn't get your location."),
      { enableHighAccuracy: true, timeout: 25_000 },
    );
  }

  async function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = new FormData(event.currentTarget);
    const phone = String(form.get("phone"));
    if (!normalizePhone(phone)) {
      setError("Enter a valid phone number, for example 0300 1234567.");
      return;
    }

    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/tankers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(form), gallons, ...home }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) saveTicket(data.id);
      else setError(data.error ?? "Your request could not be saved. Please try again.");
    } catch {
      setError("No connection. Check your internet and send again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mx-auto grid max-w-5xl items-start gap-4 p-4 pb-8 lg:grid-cols-[2fr_3fr] lg:gap-6 lg:p-8">
      <section className="rounded-2xl bg-navy p-6 text-white lg:p-8">
        <Icon name="truck" className="size-10 text-water" />
        <h1 className="mt-3 text-3xl font-bold lg:text-4xl">{t("Request a water tanker")}</h1>
        <div className="mt-6 flex items-end gap-3">
          <span className="font-display text-6xl font-bold leading-none text-water">
            {queue.data ? queue.data.waiting : "–"}
          </span>
          <span className="pb-1 text-white/80">
            {t(queue.data?.waiting === 1 ? "request" : "requests")}
            <br />
            {t("in the queue now")}
          </span>
        </div>
        <ol className="mt-6 hidden space-y-3 border-t border-white/15 pt-6 text-white/85 sm:block">
          {STEPS.map((step, index) => (
            <li key={step} className="flex gap-3">
              <span className="font-display font-bold text-water">{index + 1}</span>
              {t(step)}
            </li>
          ))}
        </ol>
      </section>

      <form onSubmit={submit} className="card grid gap-4 p-5 sm:grid-cols-2 lg:p-8">
        <label className="block font-semibold">
          {t("Name")}
          <input name="name" required maxLength={MAX_NAME} autoComplete="name" dir="auto" className="field" />
        </label>

        <label className="block font-semibold">
          {t("Phone number")}
          <input
            name="phone"
            type="tel"
            dir="ltr"
            required
            maxLength={20}
            autoComplete="tel"
            placeholder="0300 1234567"
            className="field"
          />
        </label>

        <label className="block font-semibold sm:col-span-2">
          {t("Area")}
          <input
            dir="auto"
            name="area"
            required
            maxLength={MAX_AREA}
            list="areas"
            placeholder={t("For example: Naya Nazimabad")}
            className="field"
          />
          <datalist id="areas">
            {AREAS.map((area) => (
              <option key={area} value={area} />
            ))}
          </datalist>
        </label>

        <label className="block font-semibold sm:col-span-2">
          {t("Address")}
          <textarea
            dir="auto"
            name="address"
            required
            maxLength={MAX_ADDRESS}
            rows={2}
            placeholder={t("House, street, block")}
            className="field"
          />
        </label>

        <div className="sm:col-span-2">
          <button type="button" onClick={shareLocation} disabled={locating} className="btn btn-plain w-full text-sm">
            <Icon name={home ? "check" : "pin"} className="size-4.5" />
            {t(locating ? "Finding you…" : "Add my location (optional)")}
          </button>
          <p className="mt-1.5 text-xs text-ink/70" aria-live="polite">
            {t(locationMessage || "It helps the driver find you, and shows the truck coming to your door.")}
          </p>
        </div>

        <fieldset className="sm:col-span-2">
          <legend className="mb-2 font-semibold">{t("Water needed (gallons)")}</legend>
          <div className="grid grid-cols-4 gap-2">
            {GALLONS.map((size) => (
              <label key={size} className="choice py-3">
                <input
                  type="radio"
                  name="size"
                  checked={gallons === size}
                  onChange={() => setGallons(size)}
                  className="sr-only"
                />
                {size.toLocaleString("en-US")}
              </label>
            ))}
          </div>
        </fieldset>

        {error && (
          <p role="alert" className="alert sm:col-span-2">
            {t(error)}
          </p>
        )}

        <div className="sm:col-span-2">
          <button type="submit" disabled={sending} className="btn btn-main w-full py-3.5 text-lg">
            {t(sending ? "Sending…" : "Join the queue")}
          </button>
          <p className="mt-2 text-center text-xs text-ink/70">
            {t("Your name, number and address are not shown to the public.")}
          </p>
        </div>
      </form>
    </div>
  );
}
