/**
 * Capa mínima de analítica para marketing.
 * Empuja eventos a `dataLayer` (Google Tag Manager / GA4 / Meta Pixel vía GTM).
 * Nombres alineados con los eventos recomendados de GA4 para e-commerce.
 */
type EventName =
  | "view_item"
  | "whatsapp_contact";

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

export function track(event: EventName, params: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer ?? [];
  window.dataLayer.push({ event, ...params });
  if (process.env.NODE_ENV === "development") {
    console.debug("[track]", event, params);
  }
}
