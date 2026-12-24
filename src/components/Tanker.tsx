"use client";

import { useTicketId } from "@/lib/use-ticket";
import QueueTicket from "./QueueTicket";
import TankerForm from "./TankerForm";

/** The form, or your place in the queue once you have asked. */
export default function Tanker() {
  const ticketId = useTicketId();
  if (ticketId === undefined) return null;
  return ticketId ? <QueueTicket key={ticketId} id={ticketId} /> : <TankerForm />;
}
