"use client";

import { useState } from "react";
import type { Account } from "@/lib/types";
import PasswordInput from "./PasswordInput";

/** The admin gives each member of staff their own sign-in. */
export default function StaffTeam(props: { team: Account[]; onChanged: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(method: "POST" | "PATCH", body: object) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/staff/team", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (response.ok) {
        props.onChanged();
        setBusy(false);
        return true;
      }
      const answer = await response.json().catch(() => ({}));
      setError(answer.error ?? "That could not be saved.");
    } catch {
      setError("No connection. Check your internet and try again.");
    }
    setBusy(false);
    return false;
  }

  async function add(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (await send("POST", Object.fromEntries(new FormData(form)))) form.reset();
  }

  return (
    <details className="card mt-3 p-4">
      <summary className="cursor-pointer text-lg font-bold">Staff accounts ({props.team.length})</summary>
      <ul className="mt-2 divide-y divide-ink/10">
        {props.team.map((account) => (
          <li key={account.username} className="flex items-center justify-between gap-3 py-2 text-sm">
            <span className={account.active ? "" : "text-ink/50 line-through"}>
              <strong>{account.name}</strong> ({account.username})
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={() => send("PATCH", { username: account.username, active: !account.active })}
              className="font-semibold underline disabled:opacity-40"
            >
              {account.active ? "Switch off" : "Switch on"}
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="mt-3 grid gap-3 sm:grid-cols-4 sm:items-end">
        <label className="text-sm font-semibold">
          Name
          <input name="name" required maxLength={60} autoComplete="off" className="field" />
        </label>
        <label className="text-sm font-semibold">
          Sign-in name
          <input name="username" required minLength={3} maxLength={30} autoCapitalize="none" autoComplete="off" className="field" />
        </label>
        <label className="text-sm font-semibold">
          Password (8 or more)
          <PasswordInput name="password" required minLength={8} autoComplete="new-password" />
        </label>
        <button type="submit" disabled={busy} className="btn btn-main text-sm">
          Add account
        </button>
      </form>
      {error && (
        <p role="alert" className="alert mt-3">
          {error}
        </p>
      )}
    </details>
  );
}
