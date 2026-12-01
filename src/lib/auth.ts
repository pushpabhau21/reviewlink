import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { passwordVersion, SESSION_COOKIE, verifySession } from "./session";

export async function currentOwner() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySession(token);
  if (!session) return null;
  const owner = await db.adminUser.findUnique({ where: { id: session.id } });
  if (!owner || await passwordVersion(owner.passwordHash) !== session.passwordVersion) return null;
  return owner;
}

export async function requireOwnerPage() {
  const owner = await currentOwner();
  if (!owner) redirect("/admin/login");
  return owner;
}
