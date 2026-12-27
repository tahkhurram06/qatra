"use client";

import type { Point } from "./types";

export function pushSupported() {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

/** Asks permission, then tells the server what this phone wants to hear about. */
export async function subscribe(extra: {
  home?: Point | null;
  ticketId?: string;
}): Promise<"ok" | "denied" | "failed"> {
  try {
    if (!pushSupported()) return "failed";
    if ((await Notification.requestPermission()) !== "granted") return "denied";

    // The offline worker receives the alerts. It isn't there while developing.
    const worker = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>((resolve) => setTimeout(resolve, 8000, null)),
    ]);
    if (!worker) return "failed";

    const { publicKey } = await (await fetch("/api/push")).json();
    const options = { userVisibleOnly: true, applicationServerKey: publicKey };
    const subscription = await worker.pushManager.subscribe(options).catch(async () => {
      // Subscribed earlier with another key: start again.
      await (await worker.pushManager.getSubscription())?.unsubscribe();
      return worker.pushManager.subscribe(options);
    });

    const response = await fetch("/api/push", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subscription, lang: document.documentElement.lang, ...extra }),
    });
    return response.ok ? "ok" : "failed";
  } catch (error) {
    console.error(error);
    return "failed";
  }
}
