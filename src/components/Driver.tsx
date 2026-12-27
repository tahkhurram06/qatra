"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/lib/i18n";
import { usePoll } from "@/lib/use-poll";
import Icon from "./Icon";

interface Trip {
  name: string;
  phone: string;
  area: string;
  address: string;
  gallons: number;
  price: number | null;
  lat: number | null;
  lng: number | null;
}

/** The page behind the driver's secret link. */
export default function Driver({ token }: { token: string }) {
  const t = useT();
  const url = `/api/driver/${encodeURIComponent(token)}`;
  const { data: trip, missing, failed } = usePoll<Trip>(url, 10_000);
  const [sharing, setSharing] = useState(false);
  const [message, setMessage] = useState("");
  const latest = useRef<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    if (!sharing || missing) return;
    let sentAt = 0;

    async function send() {
      if (!latest.current || Date.now() - sentAt < 8000) return;
      sentAt = Date.now();
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(latest.current),
        });
        const data = await response.json().catch(() => ({}));
        setMessage(response.ok ? "The resident can see where you are." : (data.error ?? "Your location could not be sent."));
      } catch {
        setMessage("No connection. Check your internet and try again.");
      }
    }

    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        latest.current = { lat: coords.latitude, lng: coords.longitude };
        send();
      },
      () => setMessage("Couldn't get your location."),
      { enableHighAccuracy: true },
    );
    // Standing still gives no new positions; keep saying where we are.
    const timer = setInterval(send, 15_000);
    // Phones stop giving the location when the screen is off.
    const awake = navigator.wakeLock?.request("screen").catch(() => null);

    return () => {
      navigator.geolocation.clearWatch(watch);
      clearInterval(timer);
      awake?.then((lock) => lock?.release());
    };
  }, [sharing, missing, url]);

  const destination = trip && (trip.lat !== null ? `${trip.lat},${trip.lng}` : `${trip.address}, ${trip.area}, Karachi`);

  return (
    <section className="mx-auto max-w-md p-4 pt-8">
      <div className="card p-6">
        <h1 className="text-3xl font-bold">{t("Tanker delivery")}</h1>
        {missing && <p className="mt-3">{t("This trip is finished, or the link is wrong.")}</p>}
        {!missing && !trip && <p className="mt-3">{t(failed ? "Can't connect. Trying again…" : "Loading…")}</p>}
        {trip && (
          <>
            <p dir="auto" className="mt-3 text-lg font-semibold wrap-break-word">
              {trip.address}, {trip.area}
            </p>
            <p dir="auto">{trip.name}</p>
            <a href={`tel:${trip.phone}`} dir="ltr" className="inline-block font-semibold text-accent underline">
              {trip.phone}
            </a>
            <p className="mt-2">
              {t("{n} gallons", { n: trip.gallons.toLocaleString("en-US") })}
              {trip.price !== null && (
                <strong> · {t("Rs {n}", { n: trip.price.toLocaleString("en-US") })}</strong>
              )}
            </p>
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination!)}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-plain mt-4 w-full"
            >
              <Icon name="pin" className="size-4.5" />
              {t("Show the way")}
            </a>
            <button
              type="button"
              onClick={() => {
                setMessage("");
                setSharing(!sharing);
              }}
              className={`btn mt-2 w-full py-3.5 text-lg ${sharing ? "bg-status-new text-white" : "btn-main"}`}
            >
              <Icon name={sharing ? "stop" : "truck"} />
              {t(sharing ? "Stop sharing" : "Share my location")}
            </button>
            <p className="mt-2 text-sm text-ink/70" role="status">
              {t(message || "Keep this screen open while you drive.")}
            </p>
          </>
        )}
      </div>
    </section>
  );
}
