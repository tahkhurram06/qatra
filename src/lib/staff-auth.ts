import "server-only";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getStore } from "./store";
import type { Member } from "./types";

// STAFF_PASSWORD signs in the admin, who can add an account for each person.
// The browser never keeps a password, only a signed note of who signed in,
// in a cookie that scripts cannot read.

export const STAFF_COOKIE = "paani-staff";
export const SESSION_SECONDS = 60 * 60 * 12;
export const ADMIN = "admin";

/** Compares without leaking, through timing, how much of the value matched. */
function same(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

const sign = (text: string) =>
  createHmac("sha256", process.env.STAFF_PASSWORD!).update(`${STAFF_COOKIE}.${text}`).digest("base64url");

/** Account passwords are stored scrambled, each with its own salt. */
export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("base64url");
  return `${salt}.${scryptSync(password, salt, 32).toString("base64url")}`;
}

function matches(password: string, stored: string) {
  const [salt, hash] = stored.split(".");
  return same(scryptSync(password, salt, 32).toString("base64url"), hash);
}

/** The cookie value for a correct name and password, otherwise null. */
export async function login(username: string, password: string): Promise<string | null> {
  const real = process.env.STAFF_PASSWORD;
  if (!real) return null;

  if (username === "" || username === ADMIN) {
    if (!same(sign(password), sign(real))) return null;
    username = ADMIN;
  } else {
    const account = await getStore().findStaff(username);
    if (!account?.active || !matches(password, account.password)) return null;
  }

  const note = Buffer.from(JSON.stringify({ u: username, until: Date.now() + SESSION_SECONDS * 1000 })).toString(
    "base64url",
  );
  return `${note}.${sign(note)}`;
}

/** Who is signed in, or null. A switched-off account is signed out at once. */
export async function signedIn(): Promise<Member | null> {
  if (!process.env.STAFF_PASSWORD) return null;
  const [note, signature] = ((await cookies()).get(STAFF_COOKIE)?.value ?? "").split(".");
  if (!note || !signature || !same(signature, sign(note))) return null;

  const { u, until } = JSON.parse(Buffer.from(note, "base64url").toString());
  if (Date.now() > until) return null;
  if (u === ADMIN) return { username: ADMIN, name: "Admin", admin: true };
  const account = await getStore().findStaff(u);
  return account?.active ? { username: account.username, name: account.name, admin: false } : null;
}
