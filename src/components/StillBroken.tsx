"use client";

import { useState } from "react";
import { useT } from "@/lib/i18n";
import Icon from "./Icon";

/** For someone at the spot who sees that a "fixed" problem is still there. */
export default function StillBroken(props: { id: string; onDone: () => void; onReopened: () => void }) {
  const { id, onDone } = props;
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState<{ text: string; n?: number } | null>(null);

  function report() {
    setBusy(true);
    setMessage(null);
    const stop = (text: string, n?: number) => {
      setMessage({ text, n });
      setBusy(false);
    };
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const response = await fetch(`/api/reports/${id}/reopen`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ lat: coords.latitude, lng: coords.longitude }),
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) return stop(data.error ?? "That could not be saved. Please try again.");
          setDone(true);
          // This button goes away once it is open, so the thanks is shown by the page.
          if (data.reopened) props.onReopened();
          else stop("Noted. {n} more person near the spot is needed to open it again.", data.needed - data.votes);
          onDone();
        } catch {
          stop("No connection. Check your internet and try again.");
        }
      },
      () => stop("Couldn't get your location."),
      { enableHighAccuracy: true, timeout: 25_000 },
    );
  }

  return (
    <>
      <button type="button" onClick={report} disabled={busy || done} className="btn btn-plain w-full px-3 text-sm">
        <Icon name="alert" className="size-4.5" />
        {t(busy ? "Checking…" : "Still not fixed")}
      </button>
      {message && (
        <p role="status" className="col-span-full rounded-xl bg-foam p-3 text-sm font-medium">
          {t(message.text, { n: message.n ?? 0 })}
        </p>
      )}
    </>
  );
}
