# ARCHITECTURE.md — Estructura y Patrones

## Stack

Next.js 16 (App Router) · React 19 · TypeScript 5 · Tailwind v4 · Supabase · Stripe · Shadcn/UI (Base UI)

---

## Módulos implementados

| Módulo | Ruta | Estado |
|---|---|---|
| Auth (login/register/invite) | `app/auth/` | ✅ |
| Super Admin — Dashboard | `app/super-admin/dashboard/` | ✅ |
| Super Admin — Cocinas CRUD | `app/super-admin/kitchens/` | ✅ |
| Super Admin — Usuarios | `app/super-admin/users/` | ✅ |
| Admin — Dashboard | `app/admin/dashboard/` | ✅ |
| Admin — Menú (productos + categorías) | `app/admin/menu/` | ✅ + imágenes |
| Admin — Inventario | `app/admin/inventory/` | ✅ + CPP triggers |
| Admin — Pedidos | `app/admin/orders/` | ✅ |
| Admin — Staff (invitaciones + avatares) | `app/admin/staff/` | ✅ |
| Admin — Settings (General + Branding) | `app/admin/settings/` | ✅ |
| Menú público | `app/menu/[slug]/` | ✅ |
| KDS | `app/kds/` | ✅ |
| Delivery | `app/delivery/` | ✅ |
| Customer Orders | `app/customer/orders/` | ✅ |
| Webhook Stripe | `app/api/webhooks/stripe/` | ✅ |
| API Invitaciones | `app/api/invitations/` | ✅ |

---

## Guards de autenticación

| Guard | Archivo | Retorna |
|---|---|---|
| `assertSuperAdmin()` | `app/super-admin/actions.ts` | `{ userId }` |
| `assertAdmin()` | `app/admin/actions.ts` | `{ userId, kitchenId, supabase }` |

Ambos usan `getUser()` (nunca `getSession()`). Siempre son la primera línea de cada Server Action.

---

## Clientes Supabase

| Cliente | Función | Cuándo usar |
|---|---|---|
| `createClient()` | `lib/supabase/server.ts` | Server Actions tenant-scoped — respeta RLS |
| `createAdminClient()` | `lib/supabase/server.ts` | Super-admin y uploads — bypasea RLS |
| `createClient()` | `lib/supabase/client.ts` | Componentes cliente — singleton |

**Regla de aislamiento**: crear el cliente dentro del request handler, nunca a nivel módulo.

---

## Flujo estándar — Server Action

```
Form (useActionState) → Server Action → assertGuard() → Supabase (RLS) → revalidatePath()
```

1. Guard al inicio — lanza si no autorizado
2. Validar inputs
3. Query con cliente correcto
4. `revalidatePath()` al final

---

## Flujo de recetas (Postgres-First)

Recetas: `ingredient_id XOR sub_product_id` (CHECK constraint en DB).

- **Detección de ciclos**: `fn_would_create_cycle()` — CTE recursivo en Postgres
- **Sync atómico**: `rpc_sync_product_recipes()` — check + delete + insert en 1 transacción
- El ciclo se detecta en DB, no en JS — elimina race conditions y N+1 de descarga

---

## Patrones obligatorios

### Async APIs Next.js 16
```typescript
// params y searchParams siempre como Promise
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
}
```

### Shadcn (Base UI) — sin asChild
```typescript
// ✅ Base UI
<Button render={<Link href="/ruta" />}>Label</Button>
<DialogTrigger render={<Button />} />

// ❌ Radix — no existe en este proyecto
<Button asChild><Link /></Button>
```

### Formularios — useActionState
```typescript
const [state, action, isPending] = useActionState(serverAction, null);
// NO react-hook-form
```

---

## Estructura de directorios clave

```
app/
├── super-admin/
│   ├── actions.ts          ← assertSuperAdmin() compartido
│   ├── kitchens/actions.ts
│   └── users/actions.ts
├── admin/
│   ├── actions.ts          ← assertAdmin() compartido
│   └── menu/actions.ts     ← usa rpc_sync_product_recipes
lib/supabase/
│   ├── server.ts           ← createClient(), createAdminClient()
│   ├── client.ts           ← createClient() singleton browser
│   └── storage.ts          ← uploadFileToStorage()
middleware.ts               ← refresca tokens, protege rutas
supabase/migrations/        ← 001→006 aplicadas
docs/                       ← DATABASE.md, ARCHITECTURE.md, STYLING.md
```
