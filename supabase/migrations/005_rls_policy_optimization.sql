-- ============================================================
-- 005_rls_policy_optimization.sql
-- Envuelve helpers RLS en subconsultas (SELECT fn())
-- → Postgres evalúa la función UNA vez por query, no por fila
-- Aplica a todas las tablas con get_my_role() / get_my_kitchen_id()
-- ============================================================

-- ── KITCHENS ─────────────────────────────────────────────────
ALTER POLICY "super_admin can do anything on kitchens"
  ON kitchens
  USING ((SELECT get_my_role()) = 'super_admin');

ALTER POLICY "kitchen members can read their kitchen"
  ON kitchens
  USING (id = (SELECT get_my_kitchen_id()));

-- ── PROFILES ─────────────────────────────────────────────────
ALTER POLICY "super_admin can do anything on profiles"
  ON profiles
  USING ((SELECT get_my_role()) = 'super_admin');

ALTER POLICY "admin can view kitchen members"
  ON profiles
  USING (
    (SELECT get_my_role()) = 'admin'
    AND kitchen_id = (SELECT get_my_kitchen_id())
  );

-- ── PENDING_INVITATIONS ──────────────────────────────────────
ALTER POLICY "super_admin can do anything on invitations"
  ON pending_invitations
  USING ((SELECT get_my_role()) = 'super_admin');

ALTER POLICY "admin can manage invitations for their kitchen"
  ON pending_invitations
  USING (
    (SELECT get_my_role()) = 'admin'
    AND kitchen_id = (SELECT get_my_kitchen_id())
  );

-- ── CATEGORIES ───────────────────────────────────────────────
ALTER POLICY "super_admin can do anything on categories"
  ON categories
  USING ((SELECT get_my_role()) = 'super_admin');

ALTER POLICY "kitchen members can read categories"
  ON categories
  USING (kitchen_id = (SELECT get_my_kitchen_id()));

ALTER POLICY "admin can manage categories"
  ON categories
  USING (
    (SELECT get_my_role()) = 'admin'
    AND kitchen_id = (SELECT get_my_kitchen_id())
  );

-- ── PRODUCTS ─────────────────────────────────────────────────
ALTER POLICY "super_admin can do anything on products"
  ON products
  USING ((SELECT get_my_role()) = 'super_admin');

ALTER POLICY "admin can manage products"
  ON products
  USING (
    (SELECT get_my_role()) = 'admin'
    AND kitchen_id = (SELECT get_my_kitchen_id())
  );

ALTER POLICY "kitchen members can read products"
  ON products
  USING (kitchen_id = (SELECT get_my_kitchen_id()));

-- ── ORDERS ───────────────────────────────────────────────────
ALTER POLICY "super_admin can do anything on orders"
  ON orders
  USING ((SELECT get_my_role()) = 'super_admin');

ALTER POLICY "kitchen members can read kitchen orders"
  ON orders
  USING (
    (SELECT get_my_role()) IN ('admin', 'staff', 'delivery')
    AND kitchen_id = (SELECT get_my_kitchen_id())
  );

ALTER POLICY "admin and staff can update orders"
  ON orders
  USING (
    (SELECT get_my_role()) IN ('admin', 'staff')
    AND kitchen_id = (SELECT get_my_kitchen_id())
  );

ALTER POLICY "delivery can update assigned orders"
  ON orders
  USING (
    (SELECT get_my_role()) = 'delivery'
    AND delivery_person_id = auth.uid()
    AND kitchen_id = (SELECT get_my_kitchen_id())
  );

-- ── ORDER_ITEMS ──────────────────────────────────────────────
ALTER POLICY "super_admin can do anything on order_items"
  ON order_items
  USING ((SELECT get_my_role()) = 'super_admin');

-- ── INGREDIENTS ──────────────────────────────────────────────
ALTER POLICY "super_admin can do anything on ingredients"
  ON ingredients
  USING ((SELECT get_my_role()) = 'super_admin');

ALTER POLICY "kitchen members manage ingredients"
  ON ingredients
  USING (kitchen_id = (SELECT get_my_kitchen_id()));

-- ── RECIPES ──────────────────────────────────────────────────
ALTER POLICY "super_admin can do anything on recipes"
  ON recipes
  USING ((SELECT get_my_role()) = 'super_admin');

ALTER POLICY "kitchen members manage recipes"
  ON recipes
  USING (
    EXISTS (
      SELECT 1 FROM products p
      WHERE p.id = parent_product_id
        AND p.kitchen_id = (SELECT get_my_kitchen_id())
    )
  );

-- ── INVENTORY_TRANSACTIONS ───────────────────────────────────
ALTER POLICY "super_admin can do anything on inv_trx"
  ON inventory_transactions
  USING ((SELECT get_my_role()) = 'super_admin');

ALTER POLICY "kitchen members read and insert inv_trx"
  ON inventory_transactions
  USING (kitchen_id = (SELECT get_my_kitchen_id()));

ALTER POLICY "kitchen members can insert inv_trx"
  ON inventory_transactions
  WITH CHECK (kitchen_id = (SELECT get_my_kitchen_id()));
