import "server-only";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";

const DEVICE_COOKIE = "qatra-device";
const ID = /^[0-9a-f-]{36}$/;

/** A random id kept in a cookie, so one browser can be counted once. */
export async function deviceId() {
  const jar = await cookies();
  let device = jar.get(DEVICE_COOKIE)?.value;
  if (!device || !ID.test(device)) {
    device = crypto.randomUUID();
    jar.set(DEVICE_COOKIE, device, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return device;
}

/** Stands for the visitor's network address without storing the address itself. */
export function addressKey(request: Request) {
  const address = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  return createHash("sha256")
    .update(`${process.env.STAFF_PASSWORD ?? ""}:${address}`)
    .digest("hex")
    .slice(0, 24);
}
