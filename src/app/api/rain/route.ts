import { connection } from "next/server";
import { readForecast } from "@/lib/rain";
import { KARACHI_CENTER } from "@/lib/report-rules";

const URL =
  "https://api.open-meteo.com/v1/forecast" +
  `?latitude=${KARACHI_CENTER.lat}&longitude=${KARACHI_CENTER.lng}` +
  "&hourly=precipitation,precipitation_probability&forecast_hours=24&timeformat=unixtime";

export async function GET() {
  await connection();
  try {
    const response = await fetch(URL, { cache: "no-store", signal: AbortSignal.timeout(6000) });
    if (!response.ok) throw new Error(`Weather service answered ${response.status}`);
    // Vercel keeps the answer for half an hour, however many people are looking.
    return Response.json(readForecast((await response.json()).hourly), {
      headers: { "Cache-Control": "public, max-age=0, s-maxage=1800" },
    });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "The forecast could not be loaded." }, { status: 502 });
  }
}
