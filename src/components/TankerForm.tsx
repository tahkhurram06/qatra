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

const FIELD = "mt-1 w-full rounded-xl border-2 border-navy/15 bg-white p-3";

export default function TankerForm() {
  const queue = usePoll<{ waiting: number }>("/api/tankers");
  const [gallons, setGallons] = useState(GALLONS[0]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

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
        body: JSON.stringify({ ...Object.fromEntries(form), gallons }),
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
    <form onSubmit={submit} className="mx-auto max-w-md space-y-4 p-4">
      <div>
        <h1 className="text-2xl font-bold">Request a water tanker</h1>
        {queue.data && (
          <p className="mt-1 text-navy/70">
            {queue.data.waiting === 0
              ? "No one is waiting right now."
              : `${queue.data.waiting} ${queue.data.waiting === 1 ? "request" : "requests"} in the queue now.`}
          </p>
        )}
      </div>

      <label className="block font-semibold">
        Name
        <input name="name" required maxLength={MAX_NAME} autoComplete="name" className={`${FIELD} font-normal`} />
      </label>

      <label className="block font-semibold">
        Phone number
        <input
          name="phone"
          type="tel"
          required
          maxLength={20}
          autoComplete="tel"
          placeholder="0300 1234567"
          className={`${FIELD} font-normal`}
        />
      </label>

      <label className="block font-semibold">
        Area
        <input
          name="area"
          required
          maxLength={MAX_AREA}
          list="areas"
          placeholder="For example: Naya Nazimabad"
          className={`${FIELD} font-normal`}
        />
        <datalist id="areas">
          {AREAS.map((area) => (
            <option key={area} value={area} />
          ))}
        </datalist>
      </label>

      <label className="block font-semibold">
        Address
        <textarea
          name="address"
          required
          maxLength={MAX_ADDRESS}
          rows={2}
          placeholder="House, street, block"
          className={`${FIELD} font-normal`}
        />
      </label>

      <fieldset>
        <legend className="mb-2 font-semibold">Water needed (gallons)</legend>
        <div className="grid grid-cols-4 gap-2">
          {GALLONS.map((size) => (
            <label
              key={size}
              className="cursor-pointer rounded-xl border-2 border-navy/15 bg-white py-2.5 text-center font-medium has-checked:border-navy has-checked:bg-water/20 has-focus-visible:outline-2"
            >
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
        <p role="alert" className="rounded-xl bg-status-new/10 p-3 text-sm text-status-new">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={sending}
        className="w-full rounded-full bg-navy py-3 font-semibold text-white disabled:opacity-40"
      >
        {sending ? "Sending…" : "Join the queue"}
      </button>
      <p className="text-center text-xs text-navy/60">
        Your name, number and address are not shown to the public.
      </p>
    </form>
  );
}
