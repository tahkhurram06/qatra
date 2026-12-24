import { cookies } from "next/headers";
import { login, STAFF_COOKIE } from "@/lib/staff-auth";

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

export async function POST(request: Request) {
  if (!process.env.STAFF_PASSWORD) {
    return fail(503, "No staff password is set. Add STAFF_PASSWORD to the settings.");
  }

  const body = await request.json().catch(() => null);
  const password = typeof body?.password === "string" ? body.password : "";
  const token = login(password);
  if (!token) {
    // Slows down someone guessing one password after another.
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return fail(401, "Wrong password.");
  }

  (await cookies()).set(STAFF_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 12,
  });
  return Response.json({ ok: true });
}

export async function DELETE() {
  (await cookies()).delete(STAFF_COOKIE);
  return Response.json({ ok: true });
}
