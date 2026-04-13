-- ============================================================
-- 001_initial.sql
-- Schema completo para SaaS Dark Kitchen multi-tenant con RLS
-- ============================================================

-- Tipos ENUM
CREATE TYPE user_role AS ENUM ('super_admin', 'admin', 'staff', 'delivery', 'customer');
CREATE TYPE kitchen_status AS ENUM ('active', 'inactive', 'suspended');
CREATE TYPE kitchen_plan AS ENUM ('starter', 'pro', 'enterprise');
CREATE TYPE order_status AS ENUM ('pending', 'confirmed', 'preparing', 'ready', 'picked_up', 'delivered', 'cancelled');

-- ============================================================
-- KITCHENS (tenant raiz)
-- ============================================================
CREATE TABLE kitchens (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name                    text NOT NULL,
  slug                    text NOT NULL UNIQUE,
  address                 text,
  phone                   text,
  logo_url                text,
  stripe_customer_id      text UNIQUE,
  stripe_subscription_id  text UNIQUE,
  plan                    kitchen_plan NOT NULL DEFAULT 'starter',
  status                  kitchen_status NOT NULL DEFAULT 'active',
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- PROFILES (extiende auth.users)
-- ============================================================
CREATE TABLE profiles (
  id          uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  kitchen_id  uuid REFERENCES kitchens(id) ON DELETE SET NULL,
  role        user_role NOT NULL DEFAULT 'customer',
  full_name   text,
  phone       text,
  avatar_url  text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- Indice critico para RLS (evita seq scans en cada policy)
CREATE INDEX profiles_kitchen_id_idx ON profiles(kitchen_id);
CREATE INDEX profiles_role_idx ON profiles(role);

-- ============================================================
-- PENDING INVITATIONS (flujo de invitacion de staff)
-- ============================================================
CREATE TABLE pending_invitations (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token       uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  kitchen_id  uuid NOT NULL REFERENCES kitchens(id) ON DELETE CASCADE,
  role        user_role NOT NULL,
  email       text NOT NULL,
  invited_by  uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  expires_at  timestamptz NOT NULL DEFAULT (now() + INTERVAL '7 days'),
  used_at     timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX pending_invitations_token_idx ON pending_invitations(token);
CREATE INDEX pending_invitations_email_idx ON pending_invitations(email);

-- ============================================================
-- CATEGORIES (catalogo por cocina)
-- ============================================================
CREATE TABLE categories (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kitchen_id  uuid NOT NULL REFERENCES kitchens(id) ON DELETE CASCADE,
  name        text NOT NULL,
  position    integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX categories_kitchen_id_idx ON categories(kitchen_id);

-- ============================================================
-- PRODUCTS
-- ============================================================
CREATE TABLE products (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kitchen_id   uuid NOT NULL REFERENCES kitchens(id) ON DELETE CASCADE,
  category_id  uuid REFERENCES categories(id) ON DELETE SET NULL,
  name         text NOT NULL,
  description  text,
  price        numeric(10,2) NOT NULL CHECK (price >= 0),
  image_url    text,
  available    boolean NOT NULL DEFAULT true,
  position     integer NOT NULL DEFAULT 0,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX products_kitchen_id_idx ON products(kitchen_id);
CREATE INDEX products_category_id_idx ON products(category_id);
CREATE INDEX products_available_idx ON products(kitchen_id, available);

-- ============================================================
-- ORDERS
-- ============================================================
CREATE TABLE orders (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kitchen_id         uuid NOT NULL REFERENCES kitchens(id) ON DELETE RESTRICT,
  customer_id        uuid NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  delivery_person_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  status             order_status NOT NULL DEFAULT 'pending',
  total              numeric(10,2) NOT NULL CHECK (total >= 0),
  delivery_address   text,
  notes              text,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX orders_kitchen_id_idx ON orders(kitchen_id);
CREATE INDEX orders_customer_id_idx ON orders(customer_id);
CREATE INDEX orders_delivery_person_id_idx ON orders(delivery_person_id);
CREATE INDEX orders_status_idx ON orders(kitchen_id, status);

-- ============================================================
-- ORDER ITEMS
-- ============================================================
CREATE TABLE order_items (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id    uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id  uuid NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity    integer NOT NULL CHECK (quantity > 0),
  unit_price  numeric(10,2) NOT NULL CHECK (unit_price >= 0),
  notes       text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX order_items_order_id_idx ON order_items(order_id);

-- ============================================================
-- TRIGGER: auto-crear profile cuando se registra un usuario
-- ============================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, role, full_name)
  VALUES (
    NEW.id,
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'customer'),
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email)
  );
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- No bloquear el registro si el trigger falla
    RAISE WARNING 'handle_new_user failed for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- FUNCION HELPER: obtener kitchen_id del usuario actual
-- (cached con security definer para evitar recursion en RLS)
-- ============================================================
CREATE OR REPLACE FUNCTION get_my_kitchen_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT kitchen_id FROM profiles WHERE id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION get_my_role()
RETURNS user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM profiles WHERE id = auth.uid()
$$;

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE kitchens ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE pending_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- RLS: kitchens
-- ============================================================
-- super_admin: acceso total
CREATE POLICY "super_admin can do anything on kitchens"
  ON kitchens FOR ALL
  USING (get_my_role() = 'super_admin');

-- admin/staff/delivery: ver solo su propia cocina
CREATE POLICY "kitchen members can read their kitchen"
  ON kitchens FOR SELECT
  USING (id = get_my_kitchen_id());

-- customers: ver cocinas activas (para el menu publico)
CREATE POLICY "customers can view active kitchens"
  ON kitchens FOR SELECT
  USING (status = 'active');

-- ============================================================
-- RLS: profiles
-- ============================================================
-- super_admin: acceso total
CREATE POLICY "super_admin can do anything on profiles"
  ON profiles FOR ALL
  USING (get_my_role() = 'super_admin');

-- Cualquier usuario autenticado puede leer su propio perfil
CREATE POLICY "users can read own profile"
  ON profiles FOR SELECT
  USING (id = auth.uid());

-- Usuarios pueden actualizar su propio perfil
CREATE POLICY "users can update own profile"
  ON profiles FOR UPDATE
  USING (id = auth.uid());

-- admin puede ver perfiles de su cocina
CREATE POLICY "admin can view kitchen members"
  ON profiles FOR SELECT
  USING (
    get_my_role() = 'admin'
    AND kitchen_id = get_my_kitchen_id()
  );

-- ============================================================
-- RLS: pending_invitations
-- ============================================================
CREATE POLICY "super_admin can do anything on invitations"
  ON pending_invitations FOR ALL
  USING (get_my_role() = 'super_admin');

CREATE POLICY "admin can manage invitations for their kitchen"
  ON pending_invitations FOR ALL
  USING (
    get_my_role() = 'admin'
    AND kitchen_id = get_my_kitchen_id()
  );

-- Cualquiera puede leer una invitacion por token (para aceptarla)
-- Esto se maneja via service_role en Server Action, no expuesto directamente

-- ============================================================
-- RLS: categories
-- ============================================================
CREATE POLICY "super_admin can do anything on categories"
  ON categories FOR ALL
  USING (get_my_role() = 'super_admin');

-- Kitchen members pueden leer categorias de su cocina
CREATE POLICY "kitchen members can read categories"
  ON categories FOR SELECT
  USING (kitchen_id = get_my_kitchen_id());

-- admin puede gestionar categorias de su cocina
CREATE POLICY "admin can manage categories"
  ON categories FOR ALL
  USING (
    get_my_role() = 'admin'
    AND kitchen_id = get_my_kitchen_id()
  );

-- Publico puede ver categorias de cocinas activas (menu publico)
CREATE POLICY "public can view categories of active kitchens"
  ON categories FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM kitchens k
      WHERE k.id = kitchen_id AND k.status = 'active'
    )
  );

-- ============================================================
-- RLS: products
-- ============================================================
CREATE POLICY "super_admin can do anything on products"
  ON products FOR ALL
  USING (get_my_role() = 'super_admin');

CREATE POLICY "admin can manage products"
  ON products FOR ALL
  USING (
    get_my_role() = 'admin'
    AND kitchen_id = get_my_kitchen_id()
  );

CREATE POLICY "kitchen members can read products"
  ON products FOR SELECT
  USING (kitchen_id = get_my_kitchen_id());

-- Publico puede ver productos disponibles de cocinas activas
CREATE POLICY "public can view available products of active kitchens"
  ON products FOR SELECT
  USING (
    available = true
    AND EXISTS (
      SELECT 1 FROM kitchens k
      WHERE k.id = kitchen_id AND k.status = 'active'
    )
  );

-- ============================================================
-- RLS: orders
-- ============================================================
CREATE POLICY "super_admin can do anything on orders"
  ON orders FOR ALL
  USING (get_my_role() = 'super_admin');

-- Customer: solo sus propios pedidos
CREATE POLICY "customers can read own orders"
  ON orders FOR SELECT
  USING (customer_id = auth.uid());

CREATE POLICY "customers can create orders"
  ON orders FOR INSERT
  WITH CHECK (customer_id = auth.uid());

-- Staff/admin/delivery: ven pedidos de su cocina
CREATE POLICY "kitchen members can read kitchen orders"
  ON orders FOR SELECT
  USING (
    get_my_role() IN ('admin', 'staff', 'delivery')
    AND kitchen_id = get_my_kitchen_id()
  );

-- Admin/staff pueden actualizar estado del pedido
CREATE POLICY "admin and staff can update orders"
  ON orders FOR UPDATE
  USING (
    get_my_role() IN ('admin', 'staff')
    AND kitchen_id = get_my_kitchen_id()
  );

-- Delivery puede actualizar pedidos asignados a ellos
CREATE POLICY "delivery can update assigned orders"
  ON orders FOR UPDATE
  USING (
    get_my_role() = 'delivery'
    AND delivery_person_id = auth.uid()
    AND kitchen_id = get_my_kitchen_id()
  );

-- ============================================================
-- RLS: order_items
-- ============================================================
CREATE POLICY "super_admin can do anything on order_items"
  ON order_items FOR ALL
  USING (get_my_role() = 'super_admin');

CREATE POLICY "users can read own order items"
  ON order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM orders o
      WHERE o.id = order_id AND o.customer_id = auth.uid()
    )
  );

CREATE POLICY "users can create order items for own orders"
  ON order_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM orders o
      WHERE o.id = order_id AND o.customer_id = auth.uid()
    )
  );

CREATE POLICY "kitchen members can read order items"
  ON order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM orders o
      WHERE o.id = order_id AND o.kitchen_id = get_my_kitchen_id()
    )
  );

-- ============================================================
-- REALTIME: habilitar para las tablas que necesitan suscripciones
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE orders;
ALTER PUBLICATION supabase_realtime ADD TABLE order_items;

-- ============================================================
-- UPDATED_AT trigger
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER kitchens_updated_at
  BEFORE UPDATE ON kitchens
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
