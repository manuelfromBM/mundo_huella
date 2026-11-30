# Mundo Huella · Boceto e-commerce

Tienda online de alimento para mascotas (Melipilla). Catálogo con filtros, carrito y envío del pedido por WhatsApp.

**Stack:** Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS v4

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # build de producción
```

Copia `.env.example` a `.env.local`. En desarrollo, si no defines `ADMIN_PASSWORD`, la contraseña del panel es `admin123`. En producción, `ADMIN_PASSWORD` y `SESSION_SECRET` son obligatorias.

## Mapa del sitio

| Ruta | Qué es | Rol en el embudo |
|---|---|---|
| `/` | Home | Atracción → confianza → exploración → cierre |
| `/catalogo` | Catálogo con filtros (mascota, categoría, edad, marca, búsqueda, orden) | Exploración |
| `/producto/[slug]` | Ficha con formatos, stock, upsell de relacionados | Decisión |
| `/carrito` | Checkout: entrega, datos, pago → **mensaje de WhatsApp** | Conversión |
| `/despacho` | Zonas, costos, medios de pago | Resolver objeciones |
| `/nosotros` | Historia y valores | Confianza |
| `/contacto` | WhatsApp, horario, redes, mapa | Contacto / tráfico local |
| `/admin` | Panel de administración (ver abajo) | Operación |

## Secciones de la home (`src/components/sections`)

1. **AnnouncementBar**: despacho gratis, entrega el mismo día.
2. **Hero**: propuesta de valor, 2 CTA, prueba social y oferta de 1ª compra.
3. **TrustBar**: despacho, retiro, pagos, atención humana.
4. **ShopBy**: atajos por especie y categoría.
5. **Featured**: los más vendidos.
6. **ClubBanner**: *Club Huella*, recordatorio de recompra por WhatsApp más fidelización.
7. **HowToBuy**: compra en 3 pasos (explica el flujo por WhatsApp).
8. **Testimonials**: prueba social *(textos de ejemplo, reemplazar por reseñas reales)*.
9. **Faq**: objeciones y JSON-LD `FAQPage` para SEO.
10. **FinalCta**: cierre con el código `HUELLA10`.

## Palancas de marketing incluidas

- **Carrito → WhatsApp** (`src/lib/whatsapp.ts`): el pedido llega armado con productos, total, entrega, dirección y pago.
- **Barra de progreso a despacho gratis** en el carrito y el checkout, para subir el ticket promedio.
- **Venta cruzada** en el carrito (snack de la misma especie) y productos relacionados en la ficha.
- **Urgencia**: aviso de stock bajo y badges (Más vendido, Oferta -%, Nuevo, Premium).
- **Botón flotante de WhatsApp** (`floating-actions.tsx`) en todas las páginas.
- **Analítica** (`src/lib/track.ts`): eventos GA4 e-commerce (`view_item`, `add_to_cart`, `view_cart`, `whatsapp_checkout`…) hacia `dataLayer`, listos para GTM / Meta Pixel.
- **SEO local**: metadata por página, OpenGraph, JSON-LD `PetStore`, `Product` y `FAQPage`, `sitemap.xml` y `robots.txt`.

## Panel de administración (`/admin`)

Acceso con contraseña (`ADMIN_PASSWORD`). Todo lo que se guarda se publica al instante en la tienda.

| Pantalla | Qué permite |
|---|---|
| **Resumen** `/admin` | Productos publicados, formatos sin stock, stock bajo con **edición rápida en línea**, valor del inventario y aviso de productos sin foto |
| **Productos** `/admin/productos` | Buscar, filtrar (publicados / ocultos / stock bajo), publicar u ocultar con un clic, eliminar |
| **Crear / editar** | Nombre, marca, mascota, edad, categoría, descripción, destacados, **formatos con precio, precio "antes" y stock**, **foto**, etiqueta, destacado en home, emoji y color de respaldo. Incluye vista previa en vivo |
| **Ajustes** `/admin/ajustes` | WhatsApp de pedidos, dirección, mapa, redes, horarios, **barra de anuncios**, despacho gratis desde $X, zonas y costos de despacho, datos bancarios |

### Cómo funciona

- **Sesión**: cookie `httpOnly` firmada con HMAC (`src/server/session-token.ts`) que dura 7 días. `src/proxy.ts` redirige al login sin sesión, y además **cada página y Server Action vuelve a verificar** la sesión (`requireAdmin`).
- **Datos**: SQLite (`better-sqlite3`), en el archivo `storage/mundo-huella.db`. Ver [Base de datos](#base-de-datos).
- **Fotos**: se guardan en `storage/uploads/` con un nombre aleatorio (uuid), las sirve `src/app/uploads/[file]/route.ts` y pasan por `next/image`. Se aceptan JPG, PNG, WebP y AVIF de hasta 4 MB. Al reemplazar o eliminar un producto, la foto anterior se borra.
- **Caché**: la tienda lee con `"use cache"`, `cacheTag` y `cacheLife("minutes")` (`src/server/queries.ts`), así que sigue prerenderizada y rápida. Al guardar, el panel invalida con `updateTag()` y además vuelve a invalidar 3 s después con `after()`, porque una regeneración en segundo plano que empezó antes del guardado podría reescribir datos viejos. Resultado: los cambios se ven en ~0–3 s.
- **El panel lee directo de SQLite**, sin caché, y siempre muestra el estado real.
- **Validación**: con Zod en el servidor (`src/server/schemas.ts`). Los errores se muestran en cada campo sin perder lo escrito.

## Base de datos

SQLite con [`better-sqlite3`](https://github.com/WiseLibs/better-sqlite3), en modo WAL (lecturas concurrentes con una escritura) y con `foreign_keys` activado.

```
storage/
├── mundo-huella.db        # base de datos (+ archivos -wal y -shm mientras corre)
├── uploads/               # fotos de productos
└── backups/               # respaldos de npm run db:backup
```

| Tabla | Contenido |
|---|---|
| `products` | Un producto por fila. `highlights` va en JSON, `active` y `featured` son 0/1 y `position` define el orden |
| `variants` | Formatos con `price`, `compare_at` y `stock` en CLP enteros. `ON DELETE CASCADE` hacia `products`. Tiene `CHECK` para que no haya precios ni stock negativos y para que `compare_at > price` |
| `settings` | Ajustes del negocio: una fila por clave, con el valor en JSON |

- **Código**: `src/server/db.ts` (conexión, migraciones, semilla) y `src/server/store.ts` (consultas). Es la única capa que conoce SQL.
- **Migraciones**: arreglo `migrations` en `db.ts`, versionado con `PRAGMA user_version`. Corren solas al abrir la base, dentro de una transacción `IMMEDIATE`, de modo que si varios procesos abren a la vez solo uno migra. **Para cambiar el esquema, agrega una migración nueva al final. Nunca edites una existente.**
- **Primera vez**: crea las tablas y carga `src/data/seed.ts`. Si encuentra un `storage/db.json` del almacenamiento anterior, importa esos datos y lo renombra a `db.json.migrado`.
- **Respaldo en caliente** (no hay que detener la tienda):
  ```bash
  npm run db:backup     # → storage/backups/mundo-huella-AAAA-MM-DD-HHMMSS.db
  ```
  Respalda también `storage/uploads/`, que es donde están las fotos.
- **Inspeccionar**: `sqlite3 storage/mundo-huella.db` o cualquier visor de SQLite. Si editas a mano, la tienda lo refleja en ~1 minuto.

### ⚠️ Hosting

SQLite necesita **un servidor con disco persistente**: VPS, Railway, Render o Fly.io con volumen, apuntando `DATA_DIR` al volumen. Tiene que haber una sola instancia, porque SQLite no se comparte entre servidores. **No sirve en Vercel** (serverless). Para Vercel o varias instancias hay que reemplazar `src/server/store.ts` por Postgres/Supabase (o Turso/libSQL, que es compatible con SQLite) y `src/server/uploads.ts` por un storage de archivos. Las páginas no cambian.

Lo ideal es hacer el build en el mismo servidor y con el mismo `DATA_DIR` de producción. Si el build se hace en otro lado (Docker, CI), la tienda parte mostrando los datos del build y se actualiza sola con los reales en ~1 minuto.

## Dónde se cambia cada cosa

- Contenido editable (productos, despacho, horarios, anuncios, banco): **desde `/admin`**
- Datos iniciales (solo la primera vez que se crea la base): `src/data/seed.ts`
- Taxonomía (categorías, mascotas, edades, etiquetas): `src/data/catalog.ts`
- Nombre, URL y textos fijos de la marca: `src/data/settings.ts`
- Colores y tipografías: `src/app/globals.css` (`@theme`)

## Pendiente para producción

- [ ] Cargar productos y fotos reales desde el panel.
- [ ] Programar `npm run db:backup` (cron diario) y copiar los respaldos fuera del servidor.
- [ ] Si se publica en Vercel o con varias instancias: migrar el store a Postgres/Supabase o Turso (ver "Hosting").
- [ ] Usuarios individuales en el panel (hoy hay una sola contraseña compartida) y límite de intentos de login por IP.
- [ ] Logo e identidad definitiva (`src/components/logo.tsx`).
- [ ] Dirección, horario, datos bancarios y redes reales.
- [ ] Webpay Plus (Transbank) en el checkout.
- [ ] GTM / GA4 / Meta Pixel en el layout.
