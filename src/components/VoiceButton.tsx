"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useT } from "@/lib/i18n";
import { toWav } from "@/lib/to-wav";
import type { ReportType } from "@/lib/types";
import { useOnline } from "@/lib/use-online";
import Icon from "./Icon";

const MAX_SECONDS = 30;
const never = () => () => {};
const canRecord = () => !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined";

/** Say the problem in Urdu or English instead of typing it. */
export default function VoiceButton(props: { onHeard: (note: string, type: ReportType | null) => void }) {
  const t = useT();
  const online = useOnline();
  const supported = useSyncExternalStore(never, canRecord, () => false);
  const [state, setState] = useState<"idle" | "asking" | "recording" | "working">("idle");
  const [seconds, setSeconds] = useState(0);
  const [message, setMessage] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const gone = useRef(false);

  // Leaving the screen turns the microphone off and throws the recording away.
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      if (recorder.current?.state === "recording") recorder.current.stop();
    };
  }, []);

  useEffect(() => {
    if (state !== "recording") return;
    const started = Date.now();
    const timer = setInterval(() => {
      const passed = Math.floor((Date.now() - started) / 1000);
      setSeconds(passed);
      if (passed >= MAX_SECONDS && recorder.current?.state === "recording") recorder.current.stop();
    }, 250);
    return () => clearInterval(timer);
  }, [state]);

  async function send(recording: Blob) {
    setState("working");
    try {
      const response = await fetch("/api/voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audio: await toWav(recording) }),
        signal: AbortSignal.timeout(45_000),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) setMessage(data.error ?? "Couldn't understand it just now. Try again, or type it.");
      else if (!data.note) setMessage("Couldn't hear a water problem. Try again, or type it.");
      else {
        props.onHeard(data.note, data.type);
        setMessage("Written from your voice. Check it before you send.");
      }
    } catch {
      setMessage("Couldn't understand it just now. Try again, or type it.");
    }
    setState("idle");
  }

  async function start() {
    setMessage("");
    setState("asking");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setMessage("Allow the microphone to use voice, or type instead.");
      setState("idle");
      return;
    }
    const release = () => stream.getTracks().forEach((track) => track.stop());
    if (gone.current) return release();

    const parts: Blob[] = [];
    const next = new MediaRecorder(stream);
    next.ondataavailable = (event) => parts.push(event.data);
    next.onstop = () => {
      release();
      if (!gone.current) send(new Blob(parts, { type: next.mimeType }));
    };
    recorder.current = next;
    next.start();
    setSeconds(0);
    setState("recording");
  }

  if (!supported) return null;
  const recording = state === "recording";

  return (
    <div>
      <button
        type="button"
        onClick={recording ? () => recorder.current?.stop() : start}
        disabled={!online || state === "asking" || state === "working"}
        className={`btn w-full ${recording ? "bg-status-new text-white" : "btn-plain"}`}
      >
        <span className="relative flex">
          {recording && <span className="absolute -inset-1.5 animate-ring rounded-full border-2 border-white" />}
          <Icon name={recording ? "stop" : "mic"} className={`size-5 ${state === "working" ? "animate-pulse" : ""}`} />
        </span>
        {recording ? t("Stop recording") : state === "working" ? t("Writing it down…") : t("Say it instead")}
        {recording && <span className="text-sm font-normal">{t("Listening… {n}s", { n: seconds })}</span>}
      </button>
      <p className="mt-1.5 text-xs font-normal text-ink/70" aria-live="polite">
        {!online
          ? t("Voice needs internet. You can type instead.")
          : t(message || "Speak in Urdu or English. Google Gemini writes it down; Qatra does not keep the recording.")}
      </p>
    </div>
  );
}
