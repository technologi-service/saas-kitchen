"use server";

import { assertAdmin } from "@/app/admin/actions";
import { revalidatePath } from "next/cache";

export async function createIngredient(data: {
  name: string;
  unit_measure: string;
  low_stock_threshold: number;
  initial_stock?: number;
  initial_cost?: number;
}) {
  const { supabase, kitchenId } = await assertAdmin();

  // Insertar ingrediente
  const { data: newIngredient, error } = await supabase
    .from("ingredients")
    .insert({
      kitchen_id: kitchenId,
      name: data.name,
      unit_measure: data.unit_measure,
      low_stock_threshold: data.low_stock_threshold,
      current_stock: 0,
      average_cost: 0,
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);

  // Si hay stock inicial, registrarlo como compra — el trigger de DB actualiza
  // current_stock y average_cost de forma atómica en inventory_transactions.
  if (data.initial_stock && data.initial_stock > 0) {
    const { error: txError } = await supabase
      .from("inventory_transactions")
      .insert({
        kitchen_id: kitchenId,
        ingredient_id: newIngredient.id,
        type: "purchase",
        quantity: data.initial_stock,
        unit_cost: data.initial_cost ?? 0,
        notes: "Stock inicial al crear el ingrediente",
      });

    if (txError) {
      // Revertir el ingrediente para no dejar datos huérfanos
      await supabase.from("ingredients").delete().eq("id", newIngredient.id);
      throw new Error(txError.message);
    }
  }

  revalidatePath("/admin/inventory");
}

export async function updateIngredient(
  ingredientId: string,
  data: {
    name: string;
    unit_measure: string;
    low_stock_threshold: number;
  }
) {
  const { supabase } = await assertAdmin();

  const { error } = await supabase
    .from("ingredients")
    .update({
      name: data.name,
      unit_measure: data.unit_measure,
      low_stock_threshold: data.low_stock_threshold,
    })
    .eq("id", ingredientId);

  if (error) throw new Error(error.message);

  revalidatePath("/admin/inventory");
}

export async function deleteIngredient(ingredientId: string) {
  const { supabase } = await assertAdmin();

  const { error } = await supabase
    .from("ingredients")
    .delete()
    .eq("id", ingredientId);

  if (error) throw new Error(error.message);

  revalidatePath("/admin/inventory");
}

export async function createInventoryTransaction(data: {
  ingredient_id: string;
  type: "purchase" | "waste" | "adjustment";
  quantity: number;
  unit_cost: number;
  notes?: string;
}) {
  const { supabase, kitchenId } = await assertAdmin();

  const { error } = await supabase.from("inventory_transactions").insert({
    kitchen_id: kitchenId,
    ingredient_id: data.ingredient_id,
    type: data.type,
    quantity: data.quantity,
    unit_cost: data.unit_cost,
    notes: data.notes,
  });

  if (error) throw new Error(error.message);

  revalidatePath("/admin/inventory");
}
