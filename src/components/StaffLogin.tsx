"use client";

import { useState } from "react";
import Icon from "./Icon";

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
    <form onSubmit={submit} dir="ltr" lang="en" data-english className="mx-auto max-w-md p-4 pt-10 lg:pt-20">
      <div className="card space-y-5 p-6 lg:p-8">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-navy text-water">
          <Icon name="staff" className="size-7" />
        </span>
        <div>
          <h1 className="text-3xl font-bold">Staff sign-in</h1>
          <p className="mt-1 text-ink/75">
            For the team that fixes problems and sends tankers. Reporting a problem needs no account.
          </p>
        </div>
        <label className="block font-semibold">
          Password
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="field"
          />
        </label>
        {error && (
          <p role="alert" className="alert">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className="btn btn-main w-full">
          {busy ? "Checking…" : "Sign in"}
        </button>
      </div>
    </form>
  );
}
