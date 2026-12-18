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
| **Colecciones** `/admin/colecciones` | Filas con carrusel del catálogo (ej. "Gatos"): eliges los productos, su orden y el orden de las filas; publicar u ocultar |
| **Ofertas** `/admin/ofertas` | Descuentos en % o monto fijo, aplicados a toda la tienda, productos, colecciones, categorías, marcas o tipo de mascota. Se activan o pausan con un clic y se pueden programar con fechas. Vista previa de precios |
| **Ajustes** `/admin/ajustes` | WhatsApp de pedidos, dirección, mapa, redes, horarios, despacho gratis desde $X, zonas y costos de despacho, datos bancarios |

### Cómo funciona

- **Sesión**: cookie `httpOnly` firmada con HMAC (`src/server/session-token.ts`) que dura 7 días. `src/proxy.ts` redirige al login sin sesión, y además **cada página y Server Action vuelve a verificar** la sesión (`requireAdmin`).
- **Datos**: Postgres en [Neon](https://neon.tech) con `pg`. Ver [Base de datos](#base-de-datos).
- **Fotos**: se suben a [Cloudinary](https://cloudinary.com) (`src/server/uploads.ts`, carpeta `CLOUDINARY_FOLDER`) y se guarda su URL. Se muestran con `next/image`. Se aceptan JPG, PNG, WebP y AVIF de hasta 4 MB (se limitan a 2000 px al subir). Al reemplazar o eliminar un producto, la foto anterior se borra de Cloudinary.
- **Ofertas**: `applyOffers()` (`src/data/offers.ts`) calcula los precios con las ofertas vigentes al leer el catálogo de la tienda. Así la tarjeta, la ficha, el carrito y el pedido por WhatsApp usan el mismo precio. Si a un producto le tocan varias ofertas, gana la que más descuenta.
- **Caché**: la tienda lee con `"use cache"`, `cacheTag` y `cacheLife("minutes")` (`src/server/queries.ts`), así que sigue prerenderizada y rápida. Al guardar, el panel invalida con `updateTag()` y además vuelve a invalidar 3 s después con `after()`, porque una regeneración en segundo plano que empezó antes del guardado podría reescribir datos viejos. Resultado: los cambios se ven en ~0–3 s.
- **El panel lee directo de la base**, sin caché, y siempre muestra el estado real.
- **Validación**: con Zod en el servidor (`src/server/schemas.ts`). Los errores se muestran en cada campo sin perder lo escrito.

## Base de datos

Postgres en **Neon**, con el driver [`pg`](https://node-postgres.com). Variables (ver `.env.example`):

| Variable | Para qué |
|---|---|
| `DATABASE_URL` | Cadena de conexión de Neon. Usa la **pooled** (host con `-pooler`): en serverless hay muchas conexiones cortas |
| `CLOUDINARY_URL` | `cloudinary://API_KEY:API_SECRET@CLOUD_NAME`, para las fotos |
| `CLOUDINARY_FOLDER` | Carpeta en Cloudinary (opcional, por defecto `mundo-huella/productos`) |

| Tabla | Contenido |
|---|---|
| `products` | Un producto por fila. `highlights` en JSONB, `position` define el orden |
| `variants` | Formatos con `price`, `compare_at` y `stock` en CLP enteros. `ON DELETE CASCADE` hacia `products`. `CHECK` para que no haya precios ni stock negativos y para que `compare_at > price` |
| `collections` / `collection_products` | Colecciones del catálogo y sus productos en orden |
| `offers` | Ofertas: tipo, valor, alcance (`targets` en JSONB), interruptor y fechas opcionales |
| `settings` | Ajustes del negocio: una fila por clave, valor en JSONB |

- **Código**: `src/server/db.ts` (pool, transacciones, migraciones, semilla) y `src/server/store.ts` (consultas). Es la única capa que conoce SQL.
- **Migraciones**: arreglo `migrations` en `db.ts`, versionado en la tabla `schema_migrations`. Corren solas en la primera consulta, con un `pg_advisory_xact_lock` para que si varios procesos arrancan a la vez solo uno migre. **Para cambiar el esquema, agrega una migración nueva al final. Nunca edites una existente.**
- **Primera vez**: crea las tablas y carga los datos de ejemplo de `src/data/seed.ts`.
- **Traer los datos de la versión SQLite anterior** (`storage/mundo-huella.db`), con las fotos locales que haya:
  ```bash
  npm run db:import-sqlite -- --yes   # reemplaza TODO el contenido de Neon
  ```
- **Respaldos**: Neon guarda historial (*point-in-time restore*) y permite crear *branches* para probar cambios sin tocar producción.
- **Inspeccionar**: SQL Editor del dashboard de Neon. Si editas a mano, la tienda lo refleja en ~1 minuto.

### Hosting

Neon y Cloudinary son servicios externos, así que la app no necesita disco propio y funciona en **Vercel** o cualquier hosting serverless.

`DATABASE_URL` también se necesita **en el build**: las páginas de la tienda se prerenderizan con los datos de la base. En Vercel, configúrala para *Production* y *Preview* (idealmente un *branch* de Neon distinto para Preview).

## Dónde se cambia cada cosa

- Contenido editable (productos, colecciones, ofertas, despacho, horarios, banco): **desde `/admin`**
- Datos iniciales (solo la primera vez que se crea la base): `src/data/seed.ts`
- Taxonomía (categorías, mascotas, edades, etiquetas): `src/data/catalog.ts`
- Nombre, URL y textos fijos de la marca: `src/data/settings.ts`
- Colores y tipografías: `src/app/globals.css` (`@theme`)

## Pendiente para producción

- [ ] Cargar productos y fotos reales desde el panel.
- [ ] Crear el proyecto en Neon y la cuenta en Cloudinary, y configurar las variables en el hosting.
- [ ] Usuarios individuales en el panel (hoy hay una sola contraseña compartida) y límite de intentos de login por IP.
- [ ] Logo e identidad definitiva (`src/components/logo.tsx`).
- [ ] Dirección, horario, datos bancarios y redes reales.
- [ ] Webpay Plus (Transbank) en el checkout.
- [ ] GTM / GA4 / Meta Pixel en el layout.
