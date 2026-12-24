"use client";

import { useState } from "react";

export default function StaffLogin({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.SyntheticEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/staff/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (response.ok) onDone();
      else {
        const data = await response.json().catch(() => ({}));
        setError(data.error ?? "Sign-in failed. Please try again.");
      }
    } catch {
      setError("No connection. Check your internet and try again.");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-4 p-4 pt-10">
      <h1 className="text-2xl font-bold">Staff sign-in</h1>
      <label className="block font-semibold">
        Password
        <input
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mt-1 w-full rounded-xl border-2 border-navy/15 bg-white p-3 font-normal"
        />
      </label>
      {error && (
        <p role="alert" className="rounded-xl bg-status-new/10 p-3 text-sm text-status-new">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-full bg-navy py-3 font-semibold text-white disabled:opacity-40"
      >
        {busy ? "Checking…" : "Sign in"}
      </button>
    </form>
  );
}
