import { listen } from "@/lib/voice";

export const maxDuration = 60;

/** 30 seconds of 16 kHz sound is about 1.3 million characters. */
const MAX_AUDIO_CHARS = 1_400_000;
/** A WAV file, which starts with "RIFF". */
const WAV = /^UklGR[A-Za-z0-9+/]+={0,2}$/;

// A simple brake on one address using up the Gemini allowance. Each server copy
// counts separately, so it slows abuse down rather than stopping it.
const RECENT_MS = 10 * 60_000;
const LIMIT = 10;
const calls = new Map<string, number[]>();

function tooMany(address: string) {
  const now = Date.now();
  if (calls.size > 500) calls.clear();
  const recent = (calls.get(address) ?? []).filter((time) => now - time < RECENT_MS);
  recent.push(now);
  calls.set(address, recent);
  return recent.length > LIMIT;
}

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

/** Turns a spoken description into the words of a report. */
export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return fail(503, "Voice reports are not set up.");
  if (Number(request.headers.get("content-length")) > MAX_AUDIO_CHARS + 1000) {
    return fail(413, "The recording is too long.");
  }
  if (tooMany(request.headers.get("x-forwarded-for")?.split(",")[0] ?? "local")) {
    return fail(429, "Too many recordings. Please type for a few minutes.");
  }

  const audio = (await request.json().catch(() => null))?.audio;
  if (typeof audio !== "string" || audio.length > MAX_AUDIO_CHARS || !WAV.test(audio)) {
    return fail(400, "The recording could not be read.");
  }

  try {
    return Response.json(await listen(apiKey, audio));
  } catch (error) {
    // Only the message: the full error can carry the request and its key.
    console.error(`Voice failed: ${error instanceof Error ? error.message : error}`);
    return fail(502, "Couldn't understand it just now. Try again, or type it.");
  }
}
