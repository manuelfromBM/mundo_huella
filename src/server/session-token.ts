import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Token de sesión firmado: "<expira>.<firma HMAC-SHA256>".
 * Sin dependencias de Next, para usarlo tanto en proxy.ts como en el servidor.
 */
export const SESSION_COOKIE = "mh_admin";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 días

function secret() {
  const value = process.env.SESSION_SECRET;
  if (value && value.length >= 32) return value;
  if (process.env.NODE_ENV === "production") {
    throw new Error("Falta SESSION_SECRET (mínimo 32 caracteres) en las variables de entorno.");
  }
  return "solo-desarrollo-cambiar-en-produccion-0000";
}

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

export function createToken(now = Date.now()) {
  const exp = String(now + SESSION_MAX_AGE * 1000);
  return `${exp}.${sign(`admin.${exp}`)}`;
}

export function verifyToken(token: string | undefined, now = Date.now()) {
  if (!token) return false;
  const [exp, signature] = token.split(".");
  if (!exp || !signature || !/^\d+$/.test(exp) || Number(exp) < now) return false;
  const expected = Buffer.from(sign(`admin.${exp}`));
  const received = Buffer.from(signature);
  return expected.length === received.length && timingSafeEqual(expected, received);
}
