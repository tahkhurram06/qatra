"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { alertPhone } from "@/lib/alert-phone";
import { useT } from "@/lib/i18n";
import type { TankerTicket } from "@/lib/types";
import { usePoll } from "@/lib/use-poll";
import { useTicketId } from "@/lib/use-ticket";
import Icon from "./Icon";

const NEWS = {
  on_the_way: { title: "Your tanker is on the way", body: "Please be home to receive it." },
  delivered: { title: "Tanker delivered", body: "Your request is complete." },
  declined: { title: "Tanker request cancelled", body: "Staff cancelled your request." },
};

// What this phone has already buzzed for, or been told to hide.
const ALERTED = "qatra-tanker-alerted";
const CLOSED = "qatra-tanker-closed";

function remembered(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function remember(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage is blocked: the alert may repeat after a reload.
  }
}

function Watch({ id }: { id: string }) {
  // Keeps checking while another tab or app is in front.
  const { data: ticket } = usePoll<TankerTicket>(`/api/tankers/${encodeURIComponent(id)}`, 10_000, true);
  const [closed, setClosed] = useState(() => remembered(CLOSED));
  const pathname = usePathname();
  const t = useT();
  const status = ticket?.status;

  useEffect(() => {
    if (!status) return;
    const key = `${id}:${status}`;
    if (remembered(ALERTED) === key) return;
    remember(ALERTED, key);
    if (status in NEWS) {
      const news = NEWS[status as keyof typeof NEWS];
      alertPhone(t(news.title), t(news.body));
    }
  }, [id, status, t]);

  // The tanker page already says it in big letters.
  const key = `${id}:${status}`;
  if (!status || !(status in NEWS) || closed === key || pathname === "/tanker") return null;
  const news = NEWS[status as keyof typeof NEWS];

  return (
    <p
      role="status"
      className={`flex animate-rise items-center gap-3 px-4 py-2 text-sm font-medium text-white ${
        status === "declined" ? "bg-status-new" : "bg-sea"
      }`}
    >
      <Icon name="truck" className="size-5" />
      <span className="min-w-0 flex-1">{t(news.title)}</span>
      <Link href="/tanker" className="font-bold underline">
        {t("View")}
      </Link>
      <button
        type="button"
        onClick={() => {
          remember(CLOSED, key);
          setClosed(key);
        }}
        className="font-bold underline"
      >
        {t("Close")}
      </button>
    </p>
  );
}

/** Tells the person about their tanker, whichever screen they are on. */
export default function TankerWatch() {
  const id = useTicketId();
  return id ? <Watch key={id} id={id} /> : null;
}
