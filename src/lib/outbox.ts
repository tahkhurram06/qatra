"use client";

import { useSyncExternalStore } from "react";
import type { ReportType } from "./types";

// Reports made without internet wait here, on the phone, until they can be sent.
// IndexedDB, because photos are too big for localStorage.

export interface Draft {
  /** Chosen on the phone, so sending the same report twice saves it once. */
  id: string;
  type: ReportType;
  photo: string;
  note: string;
  lat: number;
  lng: number;
  takenAt: number;
}

export type SendResult =
  | { status: "sent" }
  | { status: "saved" }
  | { status: "rejected"; error: string };

/** "busy" means too many reports for now: the same one may be accepted later. */
type Posted = SendResult | { status: "busy"; error: string };

interface Outbox {
  waiting: number;
  /** The last saved report that has now reached the server. */
  sentId: string | null;
  /** A saved report the server refused, so it will not be tried again. */
  error: string;
}

const EMPTY: Outbox = { waiting: 0, sentId: null, error: "" };
let state = EMPTY;
const listeners = new Set<() => void>();

function set(patch: Partial<Outbox>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function useOutbox() {
  return useSyncExternalStore(subscribe, () => state, () => EMPTY);
}

export const dismissNotice = () => set({ sentId: null, error: "" });

/** Runs one database request and waits until it is safely written. */
function run<T>(mode: IDBTransactionMode, make: (store: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const opening = indexedDB.open("qatra", 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore("outbox", { keyPath: "id" });
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result;
      const transaction = db.transaction("outbox", mode);
      const request = make(transaction.objectStore("outbox"));
      transaction.oncomplete = () => {
        db.close();
        resolve(request.result);
      };
      transaction.onabort = () => {
        db.close();
        reject(transaction.error);
      };
    };
  });
}

const waiting = () => run<Draft[]>("readonly", (store) => store.getAll());

async function post(draft: Draft): Promise<Posted> {
  try {
    const response = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
      // A weak signal can hang for minutes. Better to keep it and try again.
      signal: AbortSignal.timeout(30_000),
    });
    if (response.ok) return { status: "sent" };
    // A server fault passes; a refused report would be refused again.
    if (response.status >= 500) return { status: "saved" };
    const data = await response.json().catch(() => ({}));
    const error = data.error ?? "The report was not accepted.";
    return { status: response.status === 429 ? "busy" : "rejected", error };
  } catch {
    return { status: "saved" };
  }
}

/** Sends now if possible, otherwise keeps the report for later. */
export async function sendOrSave(draft: Draft): Promise<SendResult> {
  const posted: Posted = navigator.onLine ? await post(draft) : { status: "saved" };
  // Sent from the form: say so now, and the form keeps what was filled in.
  const result: SendResult = posted.status === "busy" ? { status: "rejected", error: posted.error } : posted;
  if (result.status === "saved") {
    // Throws if the browser won't store it; the form then says it was not sent.
    await run("readwrite", (store) => store.put(draft));
    set({ waiting: (await waiting()).length, sentId: null });
  }
  return result;
}

let sending = false;

async function sendWaiting() {
  for (const draft of await waiting()) {
    if (!navigator.onLine) break;
    const result = await post(draft);
    // Kept on the phone, and tried again later.
    if (result.status === "saved" || result.status === "busy") break;
    await run("readwrite", (store) => store.delete(draft.id));
    set(result.status === "sent" ? { sentId: draft.id } : { error: result.error });
  }
  set({ waiting: (await waiting()).length });
}

export async function flushOutbox() {
  if (sending) return;
  sending = true;
  try {
    // The lock stops two open tabs sending the same report at once.
    if (navigator.locks) {
      await navigator.locks.request("qatra-outbox", { ifAvailable: true }, async (lock) => {
        if (lock) await sendWaiting();
      });
    } else {
      await sendWaiting();
    }
  } catch (error) {
    console.error(error);
  } finally {
    sending = false;
  }
}
