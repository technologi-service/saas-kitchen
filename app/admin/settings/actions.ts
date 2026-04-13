"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/app/admin/actions";

export type SettingsActionState = {
  error?: string;
  success?: boolean;
};

/**
 * Actualiza los datos editables de la cocina.
 */
export async function updateKitchenSettings(
  _prev: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  const { kitchenId, supabase } = await assertAdmin();

  const name = (formData.get("name") as string)?.trim();
  const address = (formData.get("address") as string)?.trim() || null;
  const phone = (formData.get("phone") as string)?.trim() || null;

  if (!name) return { error: "El nombre es requerido." };

  const { error } = await supabase
    .from("kitchens")
    .update({ name, address, phone })
    .eq("id", kitchenId);

  if (error) return { error: `Error al actualizar: ${error.message}` };

  revalidatePath("/admin/settings");
  revalidatePath("/admin"); // Actualiza nombre en layout
  return { success: true };
}
