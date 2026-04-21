-- Agrega el valor 'free' al enum kitchen_plan.
-- Debe estar en una migración separada de cualquier uso del nuevo valor
-- porque ADD VALUE no puede usarse y referenciarse en la misma transacción.
ALTER TYPE kitchen_plan ADD VALUE IF NOT EXISTS 'free' BEFORE 'starter';
