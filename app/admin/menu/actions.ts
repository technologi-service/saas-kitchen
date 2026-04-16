"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/app/admin/actions";
import { uploadFileToStorage } from "@/lib/supabase/storage";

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
  let parsedRecipes: { ingredient_id: string | null; sub_product_id: string | null; quantity: number }[] = [];
  try {
    if (recipesStr) parsedRecipes = JSON.parse(recipesStr);
  } catch {}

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

  // Subir imagen si se proporcionó
  const imageFile = formData.get("image") as File | null;
  if (imageFile && imageFile.size > 0) {
    try {
      const ext = imageFile.name.split(".").pop() ?? "jpg";
      const imageUrl = await uploadFileToStorage(
        "menu-images",
        `${kitchenId}/${newProduct.id}.${ext}`,
        imageFile
      );
      await supabase.from("products").update({ image_url: imageUrl }).eq("id", newProduct.id);
    } catch {
      // No fallar el flujo completo si la imagen no sube
    }
  }

  if (parsedRecipes.length > 0) {
    const { error: rpcError } = await supabase.rpc("rpc_sync_product_recipes", {
      p_parent_product_id: newProduct.id,
      p_recipes: parsedRecipes,
    });

    if (rpcError) {
      await supabase.from("products").delete().eq("id", newProduct.id);
      const msg = rpcError.message.includes("cycle_detected")
        ? "Referencia circular detectada: un sub-producto ya contiene este producto en su receta."
        : `Error al guardar recetas: ${rpcError.message}`;
      return { error: msg };
    }
  }

  revalidatePath("/admin/menu");
  return { success: true };
}

export async function updateProduct(
  productId: string,
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { supabase, kitchenId } = await assertAdmin();

  const name = (formData.get("name") as string)?.trim();
  const description = (formData.get("description") as string)?.trim() || null;
  const priceStr = formData.get("price") as string;
  const categoryId = (formData.get("category_id") as string) || null;
  const available = formData.get("available") === "true";

  if (!name) return { error: "El nombre es requerido." };
  const price = parseFloat(priceStr);
  if (isNaN(price) || price < 0) return { error: "Precio inválido." };

  const recipesStr = formData.get("recipes") as string;
  let parsedRecipes: { ingredient_id: string | null; sub_product_id: string | null; quantity: number }[] = [];
  try {
    if (recipesStr) parsedRecipes = JSON.parse(recipesStr);
  } catch {}

  // Resolver image_url: nueva imagen o conservar la existente
  let imageUrl: string | null | undefined;
  const imageFile = formData.get("image") as File | null;
  if (imageFile && imageFile.size > 0) {
    try {
      const ext = imageFile.name.split(".").pop() ?? "jpg";
      imageUrl = await uploadFileToStorage(
        "menu-images",
        `${kitchenId}/${productId}.${ext}`,
        imageFile
      );
    } catch {
      // Mantener imagen existente si el upload falla
    }
  } else {
    const existing = formData.get("existing_image_url") as string | null;
    imageUrl = existing || null;
  }

  const { error } = await supabase
    .from("products")
    .update({
      name,
      description,
      price,
      category_id: categoryId === "none" ? null : categoryId,
      available,
      image_url: imageUrl,
    })
    .eq("id", productId);

  if (error) return { error: `Error al actualizar: ${error.message}` };

  // Sync atómico de recetas vía RPC (cycle check + delete + insert en una transacción)
  const { error: rpcError } = await supabase.rpc("rpc_sync_product_recipes", {
    p_parent_product_id: productId,
    p_recipes: parsedRecipes,
  });

  if (rpcError) {
    const msg = rpcError.message.includes("cycle_detected")
      ? "Referencia circular detectada: un sub-producto ya contiene este producto en su receta."
      : `Error al guardar recetas: ${rpcError.message}`;
    return { error: msg };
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
