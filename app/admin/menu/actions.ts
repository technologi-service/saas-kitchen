"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/app/admin/actions";
import { uploadFileToStorage } from "@/lib/supabase/storage";

// ─── Types ──────────────────────────────────────────────────────────────────────

export type ActionState = {
  error?: string;
  success?: boolean;
};

// ─── Circular reference detection ───────────────────────────────────────────────

type SupabaseClient = Awaited<ReturnType<typeof import("@/app/admin/actions")["assertAdmin"]>>["supabase"];

function isReachable(
  adj: Record<string, string[]>,
  from: string,
  target: string
): boolean {
  const visited = new Set<string>();
  const queue: string[] = [from];
  while (queue.length > 0) {
    const node = queue.shift()!;
    if (node === target) return true;
    if (visited.has(node)) continue;
    visited.add(node);
    for (const child of adj[node] ?? []) {
      if (!visited.has(child)) queue.push(child);
    }
  }
  return false;
}

async function wouldCreateCycle(
  supabase: SupabaseClient,
  parentProductId: string,
  proposedSubProductIds: string[]
): Promise<boolean> {
  if (proposedSubProductIds.length === 0) return false;

  const { data: allRecipes } = await supabase
    .from("recipes")
    .select("parent_product_id, sub_product_id")
    .not("sub_product_id", "is", null);

  if (!allRecipes) return false;

  // Build adjacency map excluding current product's edges (they'll be replaced)
  const adj: Record<string, string[]> = {};
  for (const r of allRecipes) {
    if (!r.sub_product_id || r.parent_product_id === parentProductId) continue;
    if (!adj[r.parent_product_id]) adj[r.parent_product_id] = [];
    adj[r.parent_product_id].push(r.sub_product_id);
  }

  // Add proposed edges
  adj[parentProductId] = proposedSubProductIds;

  // A cycle exists if parentProductId is reachable from any sub-product
  for (const subId of proposedSubProductIds) {
    if (isReachable(adj, subId, parentProductId)) return true;
  }

  return false;
}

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
    const subProductIds = parsedRecipes
      .filter((r) => r.sub_product_id)
      .map((r) => r.sub_product_id as string);

    if (subProductIds.length > 0) {
      const hasCycle = await wouldCreateCycle(supabase, newProduct.id, subProductIds);
      if (hasCycle) {
        await supabase.from("products").delete().eq("id", newProduct.id);
        return { error: "Referencia circular detectada: un sub-producto ya contiene este producto en su receta." };
      }
    }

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

  // Validar circularidad antes de recrear recetas
  const subProductIds = parsedRecipes
    .filter((r) => r.sub_product_id)
    .map((r) => r.sub_product_id as string);

  if (subProductIds.length > 0) {
    const hasCycle = await wouldCreateCycle(supabase, productId, subProductIds);
    if (hasCycle) {
      return { error: "Referencia circular detectada: un sub-producto ya contiene este producto en su receta." };
    }
  }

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
