"use client";

import { useState, useSyncExternalStore } from "react";
import { useT } from "@/lib/i18n";
import { pushSupported, subscribe } from "@/lib/push-client";
import { isInKarachi } from "@/lib/report-rules";
import Icon from "./Icon";

const KEY = "qatra-home-alerts";
const never = () => () => {};

/** iPhones only allow alerts for apps added to the Home Screen. */
function ability() {
  if (pushSupported()) return "yes";
  return /iPhone|iPad/.test(navigator.userAgent) ? "add-to-home" : "no";
}

function savedChoice() {
  try {
    return localStorage.getItem(KEY) === "on" && Notification.permission === "granted";
  } catch {
    return false;
  }
}

/** "Tell me when a street near my home floods." */
export default function HomeAlerts() {
  const t = useT();
  const can = useSyncExternalStore(never, ability, () => "no");
  const saved = useSyncExternalStore(never, savedChoice, () => false);
  const [chosen, setChosen] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const on = chosen ?? saved;

  function keep(value: boolean) {
    setChosen(value);
    try {
      localStorage.setItem(KEY, value ? "on" : "off");
    } catch {
      // Storage is blocked: forgotten when the page closes.
    }
  }

  function turnOn() {
    setBusy(true);
    setMessage("");
    const fail = (text: string) => {
      setMessage(text);
      setBusy(false);
    };
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        if (!isInKarachi(coords.latitude, coords.longitude)) return fail("Your location is outside Karachi.");
        const result = await subscribe({ home: { lat: coords.latitude, lng: coords.longitude } });
        if (result === "denied") return fail("Notifications are blocked in your browser.");
        if (result === "failed") return fail("Alerts could not be set up. Try again later.");
        keep(true);
        setBusy(false);
      },
      () => fail("Couldn't get your location."),
      { enableHighAccuracy: true, timeout: 25_000 },
    );
  }

  async function turnOff() {
    setBusy(true);
    setMessage("");
    if ((await subscribe({ home: null })) === "ok") keep(false);
    else setMessage("No connection. Check your internet and try again.");
    setBusy(false);
  }

  if (can === "no") return null;

  return (
    <section className="mt-3 rounded-2xl border border-ink/15 p-4 text-sm">
      {can === "add-to-home" ? (
        <p>{t("For flood alerts on iPhone, first add Qatra to your Home Screen.")}</p>
      ) : on ? (
        <div className="flex items-center gap-3">
          <Icon name="check" className="size-5 text-accent" />
          <p className="flex-1 font-medium">{t("Flood alerts are on for your home.")}</p>
          <button type="button" onClick={turnOff} disabled={busy} className="font-semibold underline">
            {t("Turn off")}
          </button>
        </div>
      ) : (
        <>
          <button type="button" onClick={turnOn} disabled={busy} className="btn btn-plain w-full">
            <Icon name="alert" className="size-4.5" />
            {t(busy ? "Setting up…" : "Warn me about floods near home")}
          </button>
          <p className="mt-2 text-xs text-ink/70">
            {t("Tap while you are at home. That spot is saved only to send these alerts.")}
          </p>
        </>
      )}
      {message && (
        <p role="alert" className="alert mt-2">
          {t(message)}
        </p>
      )}
    </section>
  );
}
