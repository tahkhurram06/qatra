import "server-only";
import { generateVAPIDKeys, sendNotification } from "web-push";
import { distance } from "./geo";
import { getStore } from "./store";
import type { PushSub } from "./store/store";
import type { Report, TankerStatus } from "./types";
import { URDU } from "./urdu";

// Alerts that arrive even when Qatra is closed (Web Push).

/** A new flood this close to someone's home is worth an alert. */
export const NEAR_HOME_M = 1000;
/** At most one flood alert in this time, however many reports come in. */
const QUIET_MS = 60 * 60_000;
/** Who is sending, as the push services ask to be told. */
const SENDER = "https://qatra-virid.vercel.app";

// Only the browsers' own push services. Without this, anyone could make the
// server send requests to an address of their choosing.
const SERVICES = [/^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.push\.apple\.com$/, /\.notify\.windows\.com$/];

export function isPushAddress(endpoint: string) {
  try {
    const url = new URL(endpoint);
    return url.protocol === "https:" && SERVICES.some((name) => name.test(url.hostname));
  } catch {
    return false;
  }
}

/** The server's signing keys, made once and then kept in the database. */
export async function pushKeys(): Promise<{ publicKey: string; privateKey: string }> {
  const store = getStore();
  let saved = await store.setting("push-keys");
  if (!saved) {
    await store.saveSettingOnce("push-keys", JSON.stringify(generateVAPIDKeys()));
    saved = await store.setting("push-keys");
  }
  return JSON.parse(saved!);
}

type Words = [text: string, values?: Record<string, string | number>];

function say(lang: string, [text, values]: Words) {
  let out = (lang === "ur" && URDU[text]) || text;
  for (const [name, value] of Object.entries(values ?? {})) out = out.replace(`{${name}}`, () => String(value));
  return out;
}

async function send(subs: PushSub[], title: Words, body: Words, url: string, tag: string) {
  if (subs.length === 0) return;
  const keys = await pushKeys();
  await Promise.all(
    subs.map(async (sub) => {
      try {
        await sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify({ title: say(sub.lang, title), body: say(sub.lang, body), url, tag }),
          { vapidDetails: { subject: SENDER, ...keys }, TTL: 3600, urgency: "high", timeout: 10_000 },
        );
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        // The phone turned alerts off or was reset: stop keeping it.
        if (status === 404 || status === 410) await getStore().deleteSub(sub.endpoint);
        else console.error(`Alert not sent: ${status ?? (error instanceof Error ? error.message : error)}`);
      }
    }),
  );
}

const TANKER_NEWS: Partial<Record<TankerStatus, [string, string]>> = {
  on_the_way: ["Your tanker is on the way", "Please be home to receive it."],
  delivered: ["Tanker delivered", "Your request is complete."],
  declined: ["Tanker request cancelled", "Staff cancelled your request."],
};

/** Never throws: a failed alert must not undo the change that caused it. */
export async function tellTanker(ticketId: string, status: TankerStatus) {
  const news = TANKER_NEWS[status];
  if (!news) return;
  try {
    const subs = await getStore().subsForTicket(ticketId);
    await send(subs, [news[0]], [news[1]], "/tanker", "qatra-tanker");
  } catch (error) {
    console.error(error);
  }
}

/** Tells people who live near a new flood report, except whoever sent it. */
export async function tellNeighbours(report: Report, reporter: string) {
  if (report.type !== "flood" || report.isDemo || report.held) return;
  try {
    const store = getStore();
    const near = (await store.subsWithHome()).filter(
      (s) =>
        s.device !== reporter &&
        distance({ lat: s.lat!, lng: s.lng! }, report) <= NEAR_HOME_M &&
        Date.now() - (s.lastFloodAt ?? 0) > QUIET_MS,
    );
    await Promise.all(near.map((s) => store.floodSent(s.endpoint)));
    await send(
      near,
      ["Flooding reported near your home"],
      ["Someone nearby reported a flooded street. Tap to see it."],
      `/?report=${report.id}`,
      "qatra-flood",
    );
  } catch (error) {
    console.error(error);
  }
}
