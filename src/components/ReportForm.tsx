"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRef, useState } from "react";
import { compressPhoto } from "@/lib/compress-photo";
import { isInKarachi, MAX_NOTE } from "@/lib/report-rules";
import type { ReportType } from "@/lib/types";
import type { Point } from "./LocationPicker";

// Leaflet needs the browser, so it is not rendered on the server.
const LocationPicker = dynamic(() => import("./LocationPicker"), {
  ssr: false,
  loading: () => <div className="h-52 rounded-xl bg-water/10" />,
});

const TYPES: { value: ReportType; label: string }[] = [
  { value: "flood", label: "Flooded street" },
  { value: "leak", label: "Water leak" },
];

export default function ReportForm() {
  const [type, setType] = useState<ReportType | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [point, setPoint] = useState<Point | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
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

  function choosePoint(next: Point) {
    if (!isInKarachi(next.lat, next.lng)) {
      setLocationMessage("That spot is outside Karachi. Tap the right place on the map.");
      return;
    }
    setPoint(next);
    setLocationMessage("Pin set. Tap the map to move it.");
  }

  function tapMap(next: Point) {
    gpsRequest.current++;
    setLocating(false);
    choosePoint(next);
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setLocationMessage("This browser can't share location. Tap your spot on the map.");
      return;
    }
    const request = ++gpsRequest.current;
    setLocating(true);
    setLocationMessage("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (request !== gpsRequest.current) return;
        setLocating(false);
        choosePoint({ lat: coords.latitude, lng: coords.longitude });
      },
      () => {
        if (request !== gpsRequest.current) return;
        setLocating(false);
        setLocationMessage("Couldn't get your location. Tap your spot on the map.");
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  async function submit(event: React.SyntheticEvent) {
    event.preventDefault();
    if (!type || !photo || !point || sending) return;
    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, photo, note, lat: point.lat, lng: point.lng }),
      });
      if (response.ok) {
        setSent(true);
      } else {
        const data = await response.json().catch(() => ({}));
        setError(data.error ?? "Your report could not be saved. Please try again.");
      }
    } catch {
      setError("No connection. Check your internet and send again.");
    } finally {
      setSending(false);
    }
  }

  function reset() {
    setType(null);
    setPhoto(null);
    setPoint(null);
    setLocationMessage("");
    setNote("");
    setSent(false);
  }

  if (sent) {
    return (
      <section className="mx-auto max-w-md p-4 text-center" role="status">
        <p className="mx-auto mt-8 flex size-16 items-center justify-center rounded-full bg-status-fixed text-3xl text-white">
          ✓
        </p>
        <h1 className="mt-4 text-2xl font-bold">Report sent</h1>
        <p className="mt-1 text-navy/70">Thank you. It has been saved as a new report.</p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 w-full rounded-full bg-navy py-3 font-semibold text-white"
        >
          Report another
        </button>
        <Link href="/" className="mt-3 block py-2 font-medium underline">
          Back to map
        </Link>
      </section>
    );
  }

  const missing = [!type && "problem type", !photo && "photo", !point && "location"]
    .filter(Boolean)
    .join(", ");

  return (
    <form onSubmit={submit} className="mx-auto max-w-md space-y-5 p-4">
      <h1 className="text-2xl font-bold">Report a problem</h1>

      <fieldset>
        <legend className="mb-2 font-semibold">What is it?</legend>
        <div className="grid grid-cols-2 gap-2">
          {TYPES.map((option) => (
            <label
              key={option.value}
              className="cursor-pointer rounded-xl border-2 border-navy/15 bg-white py-3 text-center font-medium has-checked:border-navy has-checked:bg-water/20 has-focus-visible:outline-2"
            >
              <input
                type="radio"
                name="type"
                value={option.value}
                checked={type === option.value}
                onChange={() => setType(option.value)}
                className="sr-only"
              />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <h2 className="mb-2 font-semibold">Photo</h2>
        <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-navy/25 bg-white has-focus-visible:outline-2">
          {photo && !preparing ? (
            // A local preview, so the Next.js image optimiser is not needed.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="Your photo" className="max-h-64 w-full object-contain" />
          ) : (
            <span className="text-sm text-navy/60">
              {preparing ? "Preparing photo…" : "Take or choose a photo"}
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
        <p className="mt-1 text-xs text-navy/60">
          {photo && "Tap the photo to change it. "}
          Google Gemini checks the photo to rate how urgent it is.
        </p>
      </div>

      <div>
        <h2 className="mb-2 font-semibold">Where is it?</h2>
        <button
          type="button"
          onClick={useMyLocation}
          disabled={locating}
          className="mb-2 w-full rounded-full border-2 border-navy bg-white py-2.5 font-semibold disabled:opacity-60"
        >
          {locating ? "Finding you…" : "Use my location"}
        </button>
        <LocationPicker point={point} onPick={tapMap} />
        <p className="mt-1 text-xs text-navy/60" aria-live="polite">
          {locationMessage || "Or tap the spot on the map."}
        </p>
      </div>

      <label className="block">
        <span className="font-semibold">Details</span>
        <span className="text-sm text-navy/60"> (optional)</span>
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={MAX_NOTE}
          rows={3}
          placeholder="For example: knee-deep water near the main gate"
          className="mt-2 w-full rounded-xl border-2 border-navy/15 bg-white p-3"
        />
      </label>

      {error && (
        <p role="alert" className="rounded-xl bg-status-new/10 p-3 text-sm text-status-new">
          {error}
        </p>
      )}

      <div>
        <button
          type="submit"
          disabled={!!missing || sending || preparing}
          className="w-full rounded-full bg-navy py-3 font-semibold text-white disabled:opacity-40"
        >
          {sending ? "Sending…" : "Send report"}
        </button>
        {missing && <p className="mt-2 text-center text-xs text-navy/60">Still needed: {missing}</p>}
      </div>
    </form>
  );
}
