"use client";

import { useSyncExternalStore } from "react";

// Remembers this phone's tanker ticket, so the place in the queue
// is still there after closing the page.

const KEY = "paani-tanker-id";
const listeners = new Set<() => void>();
let memory: string | null = null; // used if the browser blocks storage

function read() {
  try {
    return localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

export function saveTicket(id: string | null) {
  memory = id;
  try {
    if (id) localStorage.setItem(KEY, id);
    else localStorage.removeItem(KEY);
  } catch {
    // Storage is blocked: the ticket lasts until the page is closed.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** undefined while loading, null when there is no ticket. */
export function useTicketId(): string | null | undefined {
  return useSyncExternalStore(subscribe, read, () => undefined);
}
