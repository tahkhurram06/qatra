"use client";

import { useSyncExternalStore } from "react";

// Remembers which reports this browser has already confirmed.
// The server also counts each browser once, so this is only for display.

const KEY = "qatra-confirmed";
const listeners = new Set<() => void>();
let memory = "";

function read() {
  try {
    return localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function useConfirmed(id: string) {
  const list = useSyncExternalStore(subscribe, read, () => "");
  return list.split(",").includes(id);
}

/** Returns an error message, or null when it worked. */
export async function confirmReport(id: string): Promise<string | null> {
  try {
    const response = await fetch(`/api/reports/${id}/confirm`, { method: "POST" });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      return data.error ?? "That could not be saved. Please try again.";
    }
  } catch {
    return "No connection. Check your internet and try again.";
  }
  memory = [read(), id].filter(Boolean).join(",");
  try {
    localStorage.setItem(KEY, memory);
  } catch {
    // Storage is blocked: remembered until the page is closed.
  }
  listeners.forEach((listener) => listener());
  return null;
}
