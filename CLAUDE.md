# CLAUDE.md — Orquestador y Validador del Proyecto

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

---

## Stack

- **Next.js 16.2.3** (App Router) · **React 19.2.4** · **TypeScript 5** · **Tailwind CSS v4** · **pnpm**
- **Supabase** (Postgres + Auth + Storage + RLS) · **Stripe** (suscripciones) · **Shadcn/UI** (usa `@base-ui/react`, NO Radix)
- Turbopack es el bundler por defecto para `dev` y `build`.

## Comandos

```bash
pnpm dev        # dev server (Turbopack)
pnpm build      # build producción (Turbopack)
pnpm start      # servir build de producción
pnpm lint       # ESLint directo (next lint fue eliminado en v16)
```

---

## Estado del Proyecto — Lo que ya existe

### Módulos implementados

| Módulo | Ruta | Estado |
|---|---|---|
| Auth (login/register/invite) | `app/auth/` | ✅ completo |
| Super Admin — Dashboard | `app/super-admin/dashboard/` | ✅ completo |
| Super Admin — Cocinas (CRUD) | `app/super-admin/kitchens/` | ✅ completo |
| Super Admin — Usuarios | `app/super-admin/users/` | ✅ completo |
| Admin — Dashboard | `app/admin/dashboard/` | ✅ completo |
| Admin — Menú (productos + categorías) | `app/admin/menu/` | ✅ completo + imágenes |
| Admin — Inventario (ingredientes + transacciones) | `app/admin/inventory/` | ✅ completo |
| Admin — Pedidos | `app/admin/orders/` | ✅ completo |
| Admin — Staff (invitaciones + avatares) | `app/admin/staff/` | ✅ completo |
| Admin — Settings (General + Branding + Facturación) | `app/admin/settings/` | ✅ completo |
| Admin — Billing (upgrade self-service) | `app/admin/billing/` | ✅ completo |
| Menú público | `app/menu/[slug]/` | ✅ existe |
| KDS (Kitchen Display System) | `app/kds/` | ✅ existe |
| Delivery | `app/delivery/` | ✅ existe |
| Customer orders | `app/customer/orders/` | ✅ existe |
| Webhook Stripe | `app/api/webhooks/stripe/` | ✅ existe |

### Migraciones Supabase

| Archivo | Contenido | Estado |
|---|---|---|
| `001_initial.sql` | Schema completo: kitchens, profiles, invitations, menu, orders, etc. | ✅ aplicada |
| `002_payment_status.sql` | `payment_status` ENUM en orders | ✅ aplicada |
| `003_inventory_and_recipes.sql` | Ingredientes, stock, recetas | ✅ aplicada |
| `004_branding_and_storage.sql` | Columnas branding en kitchens + Storage buckets | ⚠️ pendiente aplicar |
| `005_rls_policy_optimization.sql` | Envuelve `get_my_role()` y `get_my_kitchen_id()` en `(SELECT fn())` para evaluar una vez por query (evita seq scan por fila) | ⚠️ pendiente aplicar |
| `006_rpc_product_recipes.sql` | `fn_would_create_cycle` (CTE recursivo) + `rpc_sync_product_recipes` (sync atómico de recetas con detección de ciclos) | ⚠️ pendiente aplicar |
| `007_free_plan.sql` | Agrega valor `free` al enum `kitchen_plan` | ✅ aplicada |
| `008_free_plan_default.sql` | Default `free` en columna `plan` de `kitchens` | ✅ aplicada |

### Supabase Storage — Buckets

| Bucket | Uso | Path |
|---|---|---|
| `menu-images` | Fotos de productos | `{kitchenId}/{productId}.{ext}` |
| `kitchen-branding` | Logo de cocina | `{kitchenId}/logo.{ext}` |
| `avatars` | Avatar de staff | `{memberId}/avatar.{ext}` |

Utility: `lib/supabase/storage.ts` → `uploadFileToStorage(bucket, path, file)`

### Cómo aplicar migraciones pendientes

```bash
# 1. Añade la password de la DB en .env:
#    SUPABASE_DB_PASSWORD=<tu-password>
#    La encuentras en: Supabase Dashboard → Project Settings → Database → Database password

# 2. Ejecuta:
pnpm migrate
```

El script `scripts/migrate.mjs` lee el `.env`, construye la URL de conexión y corre
cada archivo SQL de la lista `PENDING` con `psql`. Para agregar una nueva migración
pendiente, añade su path a la lista `PENDING` dentro de `scripts/migrate.mjs`.

### Helpers y utilidades clave

| Archivo | Qué hace |
|---|---|
| `lib/supabase/server.ts` | `createServerClient()`, `createAdminClient()` |
| `lib/supabase/client.ts` | `createBrowserClient()` para componentes cliente |
| `lib/supabase/storage.ts` | `uploadFileToStorage()` con service_role |
| `lib/supabase/types.ts` | Tipos generados del schema |
| `lib/stripe.ts` | Cliente Stripe |

---

## Patrones Obligatorios — Seguir Siempre

### Server Actions
- Usar `useActionState` (NO react-hook-form)
- Validar rol con `assertSuperAdmin()` o equivalente al inicio de cada action
- Usar `createAdminClient()` en acciones cross-tenant (super-admin)
- Usar `createServerClient()` en acciones tenant-scoped (admin)
- Llamar `revalidatePath()` al finalizar mutaciones

### Shadcn / Base UI
- Shadcn usa `@base-ui/react` — **NO hay `asChild`**
- Composición via prop `render`: `<Button render={<Link href="..."/>}>` o `<DialogTrigger render={<Button/>}>`
- Toaster de Sonner ya está en `app/layout.tsx`

### RLS (Row Level Security)
- Cada tabla tiene policies por `kitchen_id` del perfil del usuario
- Nunca exponer datos de otra kitchen usando el cliente normal
- `createAdminClient()` bypasea RLS — usar solo en super-admin o storage uploads

### Componentes
- Server Components por defecto; `'use client'` solo cuando sea necesario
- Prefijo `_components/` para componentes privados de cada ruta

---

## Checklist de Validación — Antes de Cada Cambio o PR

### Al crear o modificar una Server Action
- [ ] ¿Valida rol al inicio (`assertSuperAdmin` u otro guard)?
- [ ] ¿Usa el cliente Supabase correcto (admin vs server)?
- [ ] ¿Llama `revalidatePath()` después de mutar?
- [ ] ¿Maneja errores y devuelve estado legible al cliente?

### Al crear o modificar un componente
- [ ] ¿Necesita `'use client'`? Si no hay hooks/eventos, hacerlo Server Component
- [ ] ¿Usa `render` en vez de `asChild` para composición con Shadcn?
- [ ] ¿El formulario usa `useActionState` y no react-hook-form?

### Al agregar una tabla o columna nueva
- [ ] ¿Hay una migración nueva en `supabase/migrations/` con nombre `00N_descripcion.sql`?
- [ ] ¿La migración incluye RLS policies si la tabla es multi-tenant?
- [ ] ¿Se actualizó `lib/supabase/types.ts` para reflejar el nuevo schema?
- [ ] ¿Está documentada en este CLAUDE.md bajo "Migraciones Supabase"?

### Al subir archivos a Storage
- [ ] ¿Usa `uploadFileToStorage()` de `lib/supabase/storage.ts`?
- [ ] ¿El path sigue el patrón `{kitchenId}/{...}`?
- [ ] ¿El bucket existe o está en la migración 004?

### Antes de hacer push / PR
- [ ] `pnpm build` pasa sin errores
- [ ] `pnpm lint` pasa sin errores
- [ ] Si hay nueva migración: documentarla en este CLAUDE.md
- [ ] Si hay nuevo módulo: agregarlo a la tabla de "Módulos implementados"

---

## Roles del Sistema

| Rol | Acceso |
|---|---|
| `super_admin` | Todo — gestión global de kitchens, usuarios, planes Stripe |
| `admin` | Su kitchen: menú, pedidos, staff, inventario, settings |
| `staff` | KDS + pedidos de su kitchen |
| `delivery` | Vista delivery + scan de pedidos |
| `customer` | Menú público + historial de sus pedidos |

---

## Next.js 16 — Diferencias Clave vs v14/v15

| Qué cambió | Comportamiento v16 |
|---|---|
| `next lint` | **Eliminado.** Usar `eslint` CLI directamente. |
| Turbopack | Default para `dev` y `build`. Config `webpack` rompe el build. |
| `serverRuntimeConfig` / `publicRuntimeConfig` | **Eliminados.** Usar `process.env` / `NEXT_PUBLIC_`. |
| ESLint config | Flat config (`eslint.config.mjs`) con `defineConfig`. |

## Tailwind CSS v4

- CSS usa `@import "tailwindcss"` (no `@tailwind base/components/utilities`)
- Tema en `@theme inline { ... }` en CSS, no en `tailwind.config.js`
- PostCSS via `@tailwindcss/postcss`

---

**RESUMEN**: Decir qué hizo (Modo Cavernícola).
