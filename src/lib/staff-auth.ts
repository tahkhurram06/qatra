import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

// One shared staff password. The browser never keeps the password itself,
// only a token made from it, in a cookie that scripts cannot read.

export const STAFF_COOKIE = "paani-staff";

const tokenFor = (password: string) =>
  createHmac("sha256", password).update(STAFF_COOKIE).digest("hex");

/** Compares without leaking, through timing, how much of the value matched. */
function same(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** The cookie value for a correct password, otherwise null. */
export function login(password: string): string | null {
  const real = process.env.STAFF_PASSWORD;
  if (!real) return null;
  const token = tokenFor(password);
  return same(token, tokenFor(real)) ? token : null;
}

export async function isStaff() {
  const real = process.env.STAFF_PASSWORD;
  const cookie = (await cookies()).get(STAFF_COOKIE)?.value;
  return !!real && !!cookie && same(cookie, tokenFor(real));
}
