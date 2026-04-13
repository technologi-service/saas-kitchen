-- ============================================================
-- 003_inventory_and_recipes.sql
-- Módulo de Inventario con Recetas Híbridas y Costeo Promedio
-- ============================================================

-- Nuevos Tipos ENUM
CREATE TYPE transaction_type AS ENUM ('purchase', 'sale', 'waste', 'adjustment');
CREATE TYPE unit_measure AS ENUM ('g', 'ml', 'unit');

-- ============================================================
-- INGREDIENTS
-- ============================================================
CREATE TABLE ingredients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kitchen_id uuid NOT NULL REFERENCES kitchens(id) ON DELETE CASCADE,
  name text NOT NULL,
  unit_measure text NOT NULL, -- Puede ser el ENUM o texto libre si lo prefieres, usaremos texto para flexibilidad en MVP
  current_stock numeric(15, 4) NOT NULL DEFAULT 0,
  average_cost numeric(15, 4) NOT NULL DEFAULT 0,
  low_stock_threshold numeric(15, 4) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ingredients_kitchen_id_idx ON ingredients(kitchen_id);

-- ============================================================
-- RECIPES (Escandallos Híbridos)
-- ============================================================
CREATE TABLE recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  ingredient_id uuid REFERENCES ingredients(id) ON DELETE CASCADE,
  sub_product_id uuid REFERENCES products(id) ON DELETE CASCADE,
  quantity numeric(15, 4) NOT NULL CHECK (quantity > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT recipe_item_check CHECK (
    (ingredient_id IS NOT NULL AND sub_product_id IS NULL) OR
    (ingredient_id IS NULL AND sub_product_id IS NOT NULL)
  )
);

CREATE INDEX recipes_parent_product_id_idx ON recipes(parent_product_id);
CREATE INDEX recipes_ingredient_id_idx ON recipes(ingredient_id);

-- ============================================================
-- INVENTORY TRANSACTIONS (Kardex / Libro Mayor)
-- ============================================================
CREATE TABLE inventory_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kitchen_id uuid NOT NULL REFERENCES kitchens(id) ON DELETE CASCADE,
  ingredient_id uuid NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
  type transaction_type NOT NULL,
  quantity numeric(15, 4) NOT NULL, -- Positivo para entradas, negativo para salidas
  unit_cost numeric(15, 4) NOT NULL DEFAULT 0,
  reference_id uuid, -- Puede ser el order_id, o null si es ajuste manual
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX inventory_transactions_ingredient_id_idx ON inventory_transactions(ingredient_id);
CREATE INDEX inventory_transactions_kitchen_id_idx ON inventory_transactions(kitchen_id);
CREATE INDEX inventory_transactions_reference_id_idx ON inventory_transactions(reference_id);

-- ============================================================
-- TRIGGERS Y FUNCIONES: COSTO PROMEDIO Y LEDGER
-- ============================================================

-- Esta función se ejecuta CADA VEZ que hay un movimiento en el invenario.
-- Mantiene el current_stock actualizado (Ledger) y recalcula el Costo Promedio (CPP).
CREATE OR REPLACE FUNCTION fn_calculate_average_cost_and_stock()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ingredient RECORD;
  v_old_stock numeric;
  v_new_total_stock numeric;
  v_new_avg_cost numeric;
BEGIN
  -- Bloqueamos la fila del ingrediente para evitar condiciones de carrera (Race conditions)
  SELECT * INTO v_ingredient FROM public.ingredients WHERE id = NEW.ingredient_id FOR UPDATE;

  -- 1. Actualizar el Costo Promedio Ponderado SI es una compra (purchase) y es una entrada (> 0)
  IF NEW.type = 'purchase' AND NEW.quantity > 0 THEN
    -- Evitamos promedios matemáticos raros si el stock estaba en negativo
    v_old_stock := GREATEST(v_ingredient.current_stock, 0); 
    v_new_total_stock := v_old_stock + NEW.quantity;
    
    IF v_new_total_stock > 0 THEN
      -- Fórmula CPP: ((StockAnterior * CostoAnterior) + (CantidadNueva * CostoNuevo)) / StockTotalNuevo
      v_new_avg_cost := ((v_old_stock * v_ingredient.average_cost) + (NEW.quantity * NEW.unit_cost)) / v_new_total_stock;
      
      UPDATE public.ingredients 
      SET average_cost = v_new_avg_cost 
      WHERE id = NEW.ingredient_id;
    END IF;
  END IF;

  -- 2. Aseguramos que el current_stock de la tabla ingredients sea el fiel reflejo de su saldo actual
  UPDATE public.ingredients
  SET current_stock = current_stock + NEW.quantity, 
      updated_at = now()
  WHERE id = NEW.ingredient_id;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_inventory_transaction_created
  AFTER INSERT ON inventory_transactions
  FOR EACH ROW EXECUTE FUNCTION fn_calculate_average_cost_and_stock();


-- ============================================================
-- TRIGGERS Y FUNCIONES: DESCUENTO DE STOCK EN VENTAS
-- ============================================================

-- Esta función lee la receta (incluso sub-recetas de hasta 2 niveles) 
-- y deduce stock ingresando transacciones automáticas.
CREATE OR REPLACE FUNCTION fn_update_stock_on_order()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_kitchen_id uuid;
  v_recipe RECORD;
  v_sub_recipe RECORD;
  v_actual_quantity numeric;
BEGIN
  -- Obtenemos el kitchen_id asociado a este order_item (vía la orden padre)
  SELECT kitchen_id INTO v_kitchen_id FROM public.orders WHERE id = NEW.order_id;
  IF NOT FOUND THEN RETURN NEW; END IF;

  -- NIVEL 1: Iteramos por cada ingrediente directo / producto asignado en la receta del product_id vendido
  FOR v_recipe IN SELECT * FROM public.recipes WHERE parent_product_id = NEW.product_id LOOP
    
    -- Si es un ingrediente directo
    IF v_recipe.ingredient_id IS NOT NULL THEN
      -- Multiplicar la cantidad de la orden * la cantidad de la receta
      v_actual_quantity := NEW.quantity * v_recipe.quantity;
      
      -- Insertamos movimiento negativo en el Kardex (esto disparará el TRIGGER anterior y bajará el current_stock)
      INSERT INTO public.inventory_transactions (kitchen_id, ingredient_id, type, quantity, reference_id, notes)
      VALUES (v_kitchen_id, v_recipe.ingredient_id, 'sale', -v_actual_quantity, NEW.order_id, 'Automático: Venta de pedido (Nivel 1)');
      
    -- Si es una sub-receta (un producto que componía a este)
    ELSIF v_recipe.sub_product_id IS NOT NULL THEN
      -- NIVEL 2: Buscamos si ese sub-producto tiene receta propia (y descontamos sus ingredientes base)
      FOR v_sub_recipe IN SELECT * FROM public.recipes WHERE parent_product_id = v_recipe.sub_product_id LOOP
        IF v_sub_recipe.ingredient_id IS NOT NULL THEN
          -- Cantidad Pedida * Cantidad de la Receta Principal * Cantidad de la Sub-Receta
          v_actual_quantity := NEW.quantity * v_recipe.quantity * v_sub_recipe.quantity;
          
          INSERT INTO public.inventory_transactions (kitchen_id, ingredient_id, type, quantity, reference_id, notes)
          VALUES (v_kitchen_id, v_sub_recipe.ingredient_id, 'sale', -v_actual_quantity, NEW.order_id, 'Automático: Venta de pedido (Nivel 2)');
        END IF;
        -- Para MVP limitamos la recursividad a este nivel (Nivel 2) para evitar loops cíclicos
      END LOOP;
    END IF;

  END LOOP;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_order_item_created_deduct_stock
  AFTER INSERT ON order_items
  FOR EACH ROW EXECUTE FUNCTION fn_update_stock_on_order();

-- Actualizaciones Updated_at
CREATE TRIGGER ingredients_updated_at BEFORE UPDATE ON ingredients FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER recipes_updated_at BEFORE UPDATE ON recipes FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- RLS (ROW LEVEL SECURITY)
-- ============================================================

ALTER TABLE ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_transactions ENABLE ROW LEVEL SECURITY;

-- Ingredients
CREATE POLICY "super_admin can do anything on ingredients" ON ingredients FOR ALL USING (get_my_role() = 'super_admin');
CREATE POLICY "kitchen members manage ingredients" ON ingredients FOR ALL USING (kitchen_id = get_my_kitchen_id());

-- Recipes (usan validación sub-select para kitchen del product padre)
CREATE POLICY "super_admin can do anything on recipes" ON recipes FOR ALL USING (get_my_role() = 'super_admin');
CREATE POLICY "kitchen members manage recipes" ON recipes FOR ALL USING (
  EXISTS (SELECT 1 FROM products p WHERE p.id = parent_product_id AND p.kitchen_id = get_my_kitchen_id())
);

-- Inventory Transactions
CREATE POLICY "super_admin can do anything on inv_trx" ON inventory_transactions FOR ALL USING (get_my_role() = 'super_admin');
CREATE POLICY "kitchen members read and insert inv_trx" ON inventory_transactions FOR SELECT USING (kitchen_id = get_my_kitchen_id());
-- Permitimos INSERT guiado por BD (manual adjustments, purchases) y desde Triggers
CREATE POLICY "kitchen members can insert inv_trx" ON inventory_transactions FOR INSERT WITH CHECK (kitchen_id = get_my_kitchen_id());
-- Las transacciones NO se deben alterar (Update/Delete bloqueados intencionalmente si no sos super admin)
