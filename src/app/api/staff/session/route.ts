import { cookies } from "next/headers";
import { login, SESSION_SECONDS, STAFF_COOKIE } from "@/lib/staff-auth";
import { getStore } from "@/lib/store";
import { addressKey } from "@/lib/visitor";

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

/** This many wrong tries from one address, then a wait. */
const TRIES = 10;
const WAIT_MS = 15 * 60_000;

export async function POST(request: Request) {
  if (!process.env.STAFF_PASSWORD) {
    return fail(503, "No staff password is set. Add STAFF_PASSWORD to the settings.");
  }

  const body = await request.json().catch(() => null);
  const password = typeof body?.password === "string" ? body.password.slice(0, 200) : "";
  const username = typeof body?.username === "string" ? body.username.trim().toLowerCase().slice(0, 30) : "";

  try {
    const token = await login(username, password);
    if (!token) {
      if (!(await getStore().hit(`sign-in:${addressKey(request)}`, WAIT_MS, TRIES))) {
        return fail(429, "Too many wrong tries. Wait 15 minutes.");
      }
      // Slows down someone guessing one password after another.
      await new Promise((resolve) => setTimeout(resolve, 1000));
      return fail(401, "Wrong name or password.");
    }

    (await cookies()).set(STAFF_COOKIE, token, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      maxAge: SESSION_SECONDS,
    });
    return Response.json({ ok: true });
  } catch (error) {
    console.error(error);
    return fail(500, "Sign-in failed. Please try again.");
  }
}

export async function DELETE() {
  (await cookies()).delete(STAFF_COOKIE);
  return Response.json({ ok: true });
}
