# DATABASE.md — Esquema, RLS y Funciones

## Migraciones aplicadas

| # | Archivo | Contenido | Estado |
|---|---|---|---|
| 001 | `001_initial.sql` | Schema base: kitchens, profiles, invitations, categories, products, orders, order_items | ✅ |
| 002 | `002_payment_status.sql` | ENUM `payment_status` en orders | ✅ |
| 003 | `003_inventory_and_recipes.sql` | ingredients, recipes, inventory_transactions + triggers CPP y stock | ✅ |
| 004 | `004_branding_and_storage.sql` | Columnas branding en kitchens + Storage buckets | ⚠️ pendiente |
| 005 | `005_rls_policy_optimization.sql` | Envuelve helpers RLS en `(SELECT fn())` — evalúa 1x por query | ✅ |
| 006 | `006_rpc_product_recipes.sql` | `fn_would_create_cycle` + `rpc_sync_product_recipes` | ✅ |

---

## Tablas

| Tabla | Tenant | Notas |
|---|---|---|
| `kitchens` | raíz | 1 fila = 1 tenant |
| `profiles` | por `kitchen_id` | extiende `auth.users` |
| `pending_invitations` | por `kitchen_id` | TTL 7 días, token uuid |
| `categories` | por `kitchen_id` | ordenadas por `position` |
| `products` | por `kitchen_id` | soft-toggle `available` |
| `recipes` | vía `products` | híbrida: ingrediente O sub-producto (CHECK constraint) |
| `ingredients` | por `kitchen_id` | stock + costo promedio ponderado |
| `inventory_transactions` | por `kitchen_id` | kardex — inmutable post-insert |
| `orders` | por `kitchen_id` | Realtime habilitado |
| `order_items` | vía `orders` | Realtime habilitado |

---

## RLS — Reglas generales

- **Todas** las tablas tienen `ENABLE ROW LEVEL SECURITY`
- Helpers: `get_my_role()` y `get_my_kitchen_id()` — `STABLE SECURITY DEFINER`
- **Desde migración 005**: todos los helpers se llaman como `(SELECT get_my_role())` — el planificador cachea el resultado por query
- `createAdminClient()` bypasea RLS — solo para super-admin y uploads

### Patrón correcto en políticas nuevas

```sql
-- ✅ Con subconsulta (cacheado)
USING ((SELECT get_my_role()) = 'admin' AND kitchen_id = (SELECT get_my_kitchen_id()))

-- ❌ Sin subconsulta (N evaluaciones por query)
USING (get_my_role() = 'admin' AND kitchen_id = get_my_kitchen_id())
```

---

## Funciones / RPC

### `get_my_kitchen_id() → uuid`
Retorna `kitchen_id` del perfil del usuario actual. `STABLE SECURITY DEFINER`.

### `get_my_role() → user_role`
Retorna `role` del perfil del usuario actual. `STABLE SECURITY DEFINER`.

### `fn_would_create_cycle(parent uuid, sub_ids uuid[]) → boolean`
CTE recursivo que detecta ciclos en el grafo de recetas. No modifica datos.

### `rpc_sync_product_recipes(parent uuid, recipes jsonb) → void`
Transacción atómica: valida ciclo → elimina recetas previas → inserta nuevas.
Lanza `EXCEPTION 'cycle_detected'` si hay ciclo.

### `fn_calculate_average_cost_and_stock()` (trigger)
Actualiza `current_stock` y `average_cost` (CPP) en `ingredients` al insertar en `inventory_transactions`.

### `fn_update_stock_on_order()` (trigger)
Al insertar en `order_items`, descuenta stock resolviendo recetas hasta nivel 2.

---

## Storage Buckets

| Bucket | Path | Usa |
|---|---|---|
| `menu-images` | `{kitchenId}/{productId}.{ext}` | Fotos de productos |
| `kitchen-branding` | `{kitchenId}/logo.{ext}` | Logo de cocina |
| `avatars` | `{memberId}/avatar.{ext}` | Avatar de staff |

Todos los uploads usan `uploadFileToStorage()` con `createAdminClient()` (service_role).
