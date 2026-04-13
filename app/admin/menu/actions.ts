"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/app/admin/actions";

// ─── Types ──────────────────────────────────────────────────────────────────────

export type ActionState = {
  error?: string;
  success?: boolean;
};

// ─── Categories ─────────────────────────────────────────────────────────────────

export async function createCategory(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { kitchenId, supabase } = await assertAdmin();

  const name = (formData.get("name") as string)?.trim();
  if (!name) return { error: "El nombre es requerido." };

  // Obtener posición máxima actual
  const { data: existing } = await supabase
    .from("categories")
    .select("position")
    .eq("kitchen_id", kitchenId)
    .order("position", { ascending: false })
    .limit(1);

  const nextPosition = existing?.[0] ? existing[0].position + 1 : 0;

  const { error } = await supabase.from("categories").insert({
    kitchen_id: kitchenId,
    name,
    position: nextPosition,
  });

  if (error) return { error: `Error al crear categoría: ${error.message}` };

  revalidatePath("/admin/menu");
  return { success: true };
}

export async function updateCategory(
  categoryId: string,
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { supabase } = await assertAdmin();

  const name = (formData.get("name") as string)?.trim();
  if (!name) return { error: "El nombre es requerido." };

  const { error } = await supabase
    .from("categories")
    .update({ name })
    .eq("id", categoryId);

  if (error) return { error: `Error al actualizar: ${error.message}` };

  revalidatePath("/admin/menu");
  return { success: true };
}

export async function deleteCategory(categoryId: string) {
  const { supabase } = await assertAdmin();

  const { error } = await supabase
    .from("categories")
    .delete()
    .eq("id", categoryId);

  if (error) throw new Error(error.message);

  revalidatePath("/admin/menu");
}

// ─── Products ───────────────────────────────────────────────────────────────────

export async function createProduct(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { kitchenId, supabase } = await assertAdmin();

  const name = (formData.get("name") as string)?.trim();
  const description = (formData.get("description") as string)?.trim() || null;
  const priceStr = formData.get("price") as string;
  const categoryId = (formData.get("category_id") as string) || null;

  if (!name) return { error: "El nombre es requerido." };
  const price = parseFloat(priceStr);
  if (isNaN(price) || price < 0) return { error: "Precio inválido." };

  const recipesStr = formData.get("recipes") as string;
  let parsedRecipes: any[] = [];
  try {
    if (recipesStr) parsedRecipes = JSON.parse(recipesStr);
  } catch (e) {}

  const { data: newProduct, error } = await supabase
    .from("products")
    .insert({
      kitchen_id: kitchenId,
      category_id: categoryId === "none" ? null : categoryId,
      name,
      description,
      price,
      available: true,
    })
    .select("id")
    .single();

  if (error) return { error: `Error al crear producto: ${error.message}` };

  if (parsedRecipes.length > 0) {
    const payload = parsedRecipes.map((r) => ({
      ...r,
      parent_product_id: newProduct.id,
    }));
    await supabase.from("recipes").insert(payload);
  }

  revalidatePath("/admin/menu");
  return { success: true };
}

export async function updateProduct(
  productId: string,
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { supabase } = await assertAdmin();

  const name = (formData.get("name") as string)?.trim();
  const description = (formData.get("description") as string)?.trim() || null;
  const priceStr = formData.get("price") as string;
  const categoryId = (formData.get("category_id") as string) || null;
  const available = formData.get("available") === "true";

  if (!name) return { error: "El nombre es requerido." };
  const price = parseFloat(priceStr);
  if (isNaN(price) || price < 0) return { error: "Precio inválido." };

  const recipesStr = formData.get("recipes") as string;
  let parsedRecipes: any[] = [];
  try {
    if (recipesStr) parsedRecipes = JSON.parse(recipesStr);
  } catch (e) {}

  const { error } = await supabase
    .from("products")
    .update({
      name,
      description,
      price,
      category_id: categoryId === "none" ? null : categoryId,
      available,
    })
    .eq("id", productId);

  if (error) return { error: `Error al actualizar: ${error.message}` };

  // Recrear las recetas (eliminamos todo y volvemos a insertar)
  await supabase.from("recipes").delete().eq("parent_product_id", productId);
  if (parsedRecipes.length > 0) {
    const payload = parsedRecipes.map((r) => ({
      ...r,
      parent_product_id: productId,
    }));
    await supabase.from("recipes").insert(payload);
  }

  revalidatePath("/admin/menu");
  return { success: true };
}

export async function toggleProductAvailability(
  productId: string,
  available: boolean
) {
  const { supabase } = await assertAdmin();

  const { error } = await supabase
    .from("products")
    .update({ available })
    .eq("id", productId);

  if (error) throw new Error(error.message);

  revalidatePath("/admin/menu");
}

export async function deleteProduct(productId: string) {
  const { supabase } = await assertAdmin();

  const { error } = await supabase
    .from("products")
    .delete()
    .eq("id", productId);

  if (error) throw new Error(error.message);

  revalidatePath("/admin/menu");
}
