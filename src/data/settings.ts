/** Datos fijos de la marca (no editables desde el panel). */
export const site = {
  name: "Mundo Huella",
  tagline: "Alimento y cariño para tu mascota en Melipilla",
  description:
    "Tienda de alimento para perros y gatos en Melipilla. Pide por WhatsApp y retira tu pedido en tienda.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://mundohuella.cl",
  city: "Melipilla",
  region: "Región Metropolitana",
} as const;

export type ShippingZone = {
  id: string;
  name: string;
  price: number;
  eta: string;
  /** Si aplica el despacho gratis sobre `freeShippingFrom`. */
  freeShipping: boolean;
};

/** Ajustes del negocio, editables desde /admin/ajustes. */
export type Settings = {
  /** Formato internacional sin "+" ni espacios, ej. 56912345678. */
  whatsapp: string;
  email: string;
  address: string;
  mapQuery: string;
  hours: { days: string; time: string }[];
  social: { instagram: string; facebook: string; tiktok: string };
  /** Mensajes de la barra superior del sitio. */
  announcements: string[];
  /** Si la Pasarela de clientes se muestra en la portada (además, necesita fotos publicadas). */
  showcaseEnabled: boolean;
  /** Si se ofrece despacho a domicilio. Apagado: la tienda solo muestra retiro en tienda. */
  delivery: boolean;
  freeShippingFrom: number;
  pickup: { name: string; eta: string };
  shippingZones: ShippingZone[];
  bank: {
    holder: string;
    rut: string;
    bank: string;
    accountType: string;
    accountNumber: string;
    email: string;
  };
};

export const PICKUP_ID = "retiro";
