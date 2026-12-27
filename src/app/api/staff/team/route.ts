import { ADMIN, hashPassword, signedIn } from "@/lib/staff-auth";
import { getStore } from "@/lib/store";

const USERNAME = /^[a-z0-9._-]{3,30}$/;

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

/** The admin adds an account for one member of staff. */
export async function POST(request: Request) {
  const me = await signedIn();
  if (!me?.admin) return fail(403, "Only the admin can do this.");

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const username = typeof body?.username === "string" ? body.username.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!name || name.length > 60) return fail(400, "Enter their name.");
  if (!USERNAME.test(username) || username === ADMIN) {
    return fail(400, "Sign-in name: 3 to 30 small letters or numbers, not \"admin\".");
  }
  if (password.length < 8 || password.length > 200) return fail(400, "Use a password of at least 8 characters.");

  try {
    const store = getStore();
    if (!(await store.addStaff(username, name, hashPassword(password)))) {
      return fail(409, "That sign-in name is taken.");
    }
    await store.record(me.name, `Added an account for ${name} (${username})`);
    return Response.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error(error);
    return fail(500, "The account could not be added.");
  }
}

/** Switch an account off or back on. Accounts are never deleted: history names them. */
export async function PATCH(request: Request) {
  const me = await signedIn();
  if (!me?.admin) return fail(403, "Only the admin can do this.");

  const body = await request.json().catch(() => null);
  if (typeof body?.username !== "string" || typeof body?.active !== "boolean") return fail(400, "Unknown change.");

  try {
    const store = getStore();
    if (!(await store.setStaffActive(body.username, body.active))) return fail(404, "Account not found.");
    await store.record(me.name, `Switched ${body.active ? "on" : "off"} the account ${body.username}`);
    return Response.json({ ok: true });
  } catch (error) {
    console.error(error);
    return fail(500, "The account could not be changed.");
  }
}
