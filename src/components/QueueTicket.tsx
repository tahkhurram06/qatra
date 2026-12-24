"use client";

import { useState } from "react";
import { timeAgo } from "@/lib/labels";
import type { TankerTicket } from "@/lib/types";
import { usePoll } from "@/lib/use-poll";
import { saveTicket } from "@/lib/use-ticket";

const BUTTON = "mt-6 w-full rounded-full py-3 font-semibold";

export default function QueueTicket({ id }: { id: string }) {
  const { data: ticket, now, failed, missing, refresh } = usePoll<TankerTicket>(
    `/api/tankers/${encodeURIComponent(id)}`,
  );
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");

  async function cancel() {
    setError("");
    try {
      const response = await fetch(`/api/tankers/${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data.error ?? "The request could not be cancelled.");
      }
      refresh();
    } catch {
      setError("No connection. Check your internet and try again.");
    }
    setConfirming(false);
  }

  const startOver = (label: string) => (
    <button type="button" onClick={() => saveTicket(null)} className={`${BUTTON} bg-navy text-white`}>
      {label}
    </button>
  );

  let content;
  if (missing) {
    content = (
      <>
        <h1 className="text-2xl font-bold">Request not found</h1>
        <p className="mt-2 text-navy/70">We could not find your earlier request.</p>
        {startOver("Request a tanker")}
      </>
    );
  } else if (!ticket) {
    content = <p className="text-navy/70">{failed ? "Can't connect. Trying again…" : "Loading…"}</p>;
  } else if (ticket.status === "delivered") {
    content = (
      <>
        <h1 className="text-2xl font-bold">Tanker delivered</h1>
        <p className="mt-2 text-navy/70">Your request is complete.</p>
        {startOver("Request another")}
      </>
    );
  } else if (ticket.status === "cancelled") {
    content = (
      <>
        <h1 className="text-2xl font-bold">Request cancelled</h1>
        <p className="mt-2 text-navy/70">You have left the queue.</p>
        {startOver("Request a tanker")}
      </>
    );
  } else {
    const ahead = (ticket.position ?? 1) - 1;
    content = (
      <>
        <h1 className="text-lg font-semibold">Your place in the queue</h1>
        <p className="mt-3 text-7xl font-bold" aria-live="polite">
          #{ticket.position}
        </p>
        <p className="mt-2 text-lg">
          {ahead === 0 ? "You're next." : `${ahead} ${ahead === 1 ? "request" : "requests"} ahead of you.`}
        </p>
        <p className="mt-4 rounded-xl bg-white p-4 text-sm text-navy/70">
          {ticket.gallons.toLocaleString("en-US")} gallons · {ticket.area}
          <br />
          Requested {timeAgo(ticket.createdAt, now)}
        </p>
        <p className="mt-3 text-xs text-navy/60">
          {failed ? "Can't refresh. Trying again…" : "This updates on its own."}
        </p>

        {confirming ? (
          <div className="mt-6 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="rounded-full border-2 border-navy bg-white py-3 font-semibold"
            >
              Keep my place
            </button>
            <button type="button" onClick={cancel} className="rounded-full bg-status-new py-3 font-semibold text-white">
              Yes, cancel
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className={`${BUTTON} border-2 border-navy/30`}>
            Cancel request
          </button>
        )}
      </>
    );
  }

  return (
    <section className="mx-auto max-w-md p-4 pt-8 text-center">
      {content}
      {error && (
        <p role="alert" className="mt-3 text-sm text-status-new">
          {error}
        </p>
      )}
    </section>
  );
}
