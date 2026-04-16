-- ============================================================
-- 006_rpc_product_recipes.sql
-- Funciones Postgres para recetas:
--   1. fn_would_create_cycle  → detección de ciclos con CTE recursivo
--   2. rpc_sync_product_recipes → sync atómico (check + delete + insert)
-- ============================================================

-- ── 1. Detección de ciclos (CTE recursivo) ───────────────────
-- Devuelve TRUE si añadir p_proposed_sub_ids como hijos de
-- p_parent_product_id crearía un ciclo en el grafo de recetas.
CREATE OR REPLACE FUNCTION fn_would_create_cycle(
  p_parent_product_id uuid,
  p_proposed_sub_ids  uuid[]
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH RECURSIVE graph AS (
    -- Punto de entrada: los sub-productos propuestos
    SELECT unnest(p_proposed_sub_ids) AS node_id

    UNION

    -- Descender por el árbol de recetas existente
    -- Excluir las aristas actuales del padre (serán reemplazadas)
    SELECT r.sub_product_id
    FROM public.recipes r
    INNER JOIN graph g ON r.parent_product_id = g.node_id
    WHERE r.sub_product_id IS NOT NULL
      AND r.parent_product_id <> p_parent_product_id
  )
  SELECT EXISTS (
    SELECT 1 FROM graph WHERE node_id = p_parent_product_id
  )
$$;

-- ── 2. Sync atómico de recetas ───────────────────────────────
-- Ejecuta en una sola transacción:
--   a) Valida ausencia de ciclo
--   b) Elimina recetas previas del producto
--   c) Inserta las nuevas recetas
--
-- p_recipes: jsonb array de objetos:
--   { "ingredient_id": uuid|null, "sub_product_id": uuid|null, "quantity": numeric }
--
-- Lanza EXCEPTION con código 'P0001' si detecta ciclo.
CREATE OR REPLACE FUNCTION rpc_sync_product_recipes(
  p_parent_product_id uuid,
  p_recipes           jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sub_ids uuid[];
BEGIN
  -- Extraer sub_product_ids no-nulos
  SELECT array_agg((r->>'sub_product_id')::uuid)
  INTO v_sub_ids
  FROM jsonb_array_elements(p_recipes) r
  WHERE r->>'sub_product_id' IS NOT NULL;

  -- Validar ciclos si hay sub-productos
  IF v_sub_ids IS NOT NULL AND array_length(v_sub_ids, 1) > 0 THEN
    IF fn_would_create_cycle(p_parent_product_id, v_sub_ids) THEN
      RAISE EXCEPTION 'cycle_detected'
        USING HINT = 'Un sub-producto ya referencia este producto en su receta';
    END IF;
  END IF;

  -- Eliminar recetas anteriores
  DELETE FROM public.recipes
  WHERE parent_product_id = p_parent_product_id;

  -- Insertar nuevas recetas
  IF p_recipes IS NOT NULL AND jsonb_array_length(p_recipes) > 0 THEN
    INSERT INTO public.recipes (parent_product_id, ingredient_id, sub_product_id, quantity)
    SELECT
      p_parent_product_id,
      (r->>'ingredient_id')::uuid,
      (r->>'sub_product_id')::uuid,
      (r->>'quantity')::numeric
    FROM jsonb_array_elements(p_recipes) r;
  END IF;
END;
$$;
