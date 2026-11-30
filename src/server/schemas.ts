import { z } from "zod";
import { BADGES, CATEGORIES, SPECIES, STAGES, TONES } from "@/data/catalog";

const money = z.number({ error: "Ingresa un número" }).int("Sin decimales").min(0, "No puede ser negativo").max(10_000_000);

export const variantInput = z.object({
  id: z.string().max(64).optional(),
  label: z.string().trim().min(1, "Cada formato necesita un nombre (ej. 3 kg)").max(40),
  price: money,
  compareAt: money.nullable().optional(),
  stock: z.number({ error: "Ingresa el stock" }).int().min(0, "No puede ser negativo").max(100_000),
});

export const productInput = z
  .object({
    name: z.string().trim().min(2, "Escribe el nombre del producto").max(120),
    brand: z.string().trim().min(1, "Escribe la marca").max(60),
    species: z.enum(SPECIES),
    stage: z.enum(STAGES),
    category: z.enum(CATEGORIES),
    description: z.string().trim().max(2000),
    highlights: z.array(z.string().trim().min(1).max(80)).max(6, "Máximo 6 destacados"),
    badge: z.enum(BADGES).nullable(),
    featured: z.boolean(),
    active: z.boolean(),
    emoji: z.string().trim().min(1, "Elige un emoji").max(16),
    tone: z.enum(TONES),
    variants: z.array(variantInput).min(1, "Agrega al menos un formato").max(12),
    removeImage: z.boolean(),
  })
  .superRefine((p, ctx) => {
    p.variants.forEach((v, i) => {
      if (v.compareAt != null && v.compareAt <= v.price) {
        ctx.addIssue({ code: "custom", path: ["variants", i, "compareAt"], message: "El precio “antes” debe ser mayor al precio actual" });
      }
    });
  });

export type ProductInput = z.infer<typeof productInput>;

const url = z.union([z.literal(""), z.url("URL inválida (debe empezar con https://)")]);

export const settingsInput = z.object({
  whatsapp: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, ""))
    .pipe(z.string().regex(/^56\d{9}$/, "Formato: 56 + 9 dígitos (ej. 56912345678)")),
  email: z.union([z.literal(""), z.email("Correo inválido")]),
  address: z.string().trim().min(3, "Escribe la dirección").max(200),
  mapQuery: z.string().trim().min(3).max(200),
  hours: z.array(z.object({ days: z.string().trim().min(1).max(40), time: z.string().trim().min(1).max(40) })).max(7),
  social: z.object({ instagram: url, facebook: url, tiktok: url }),
  announcements: z.array(z.string().trim().min(1).max(90)).max(3, "Máximo 3 mensajes"),
  freeShippingFrom: money,
  pickup: z.object({ name: z.string().trim().min(1).max(60), eta: z.string().trim().min(1).max(80) }),
  shippingZones: z
    .array(
      z.object({
        id: z.string().max(64).optional(),
        name: z.string().trim().min(1, "Nombre de la zona").max(80),
        price: money,
        eta: z.string().trim().min(1, "Tiempo de entrega").max(80),
        freeShipping: z.boolean(),
      }),
    )
    .max(10),
  bank: z.object({
    holder: z.string().trim().max(80),
    rut: z.string().trim().max(20),
    bank: z.string().trim().max(60),
    accountType: z.string().trim().max(40),
    accountNumber: z.string().trim().max(40),
    email: z.union([z.literal(""), z.email("Correo inválido")]),
  }),
});

export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string> };

export function toFormErrors(error: z.ZodError): FormState {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    errors[key] ??= issue.message;
  }
  return { ok: false, message: "Revisa los campos marcados.", errors };
}
