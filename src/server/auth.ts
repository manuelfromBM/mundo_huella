import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, SESSION_MAX_AGE, createToken, verifyToken } from "@/server/session-token";

function adminPassword() {
  const value = process.env.ADMIN_PASSWORD;
  if (value) return value;
  if (process.env.NODE_ENV === "production") {
    throw new Error("Falta ADMIN_PASSWORD en las variables de entorno.");
  }
  return "admin123";
}

export function checkPassword(input: string) {
  // Se comparan hashes de largo fijo para que timingSafeEqual no filtre el largo.
  const a = createHash("sha256").update(input).digest();
  const b = createHash("sha256").update(adminPassword()).digest();
  return timingSafeEqual(a, b);
}

export async function startSession() {
  (await cookies()).set(SESSION_COOKIE, createToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function isAdmin() {
  // La validez depende de la hora actual: se evalúa solo en el request, nunca en un prerender.
  await connection();
  return verifyToken((await cookies()).get(SESSION_COOKIE)?.value);
}

/** Usar al inicio de cada página y Server Action del panel. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
