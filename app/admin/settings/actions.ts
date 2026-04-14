"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/app/admin/actions";
import { uploadFileToStorage } from "@/lib/supabase/storage";

export type SettingsActionState = {
  error?: string;
  success?: boolean;
};

export type BrandingActionState = {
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

/**
 * Actualiza los datos de branding de la cocina.
 */
export async function updateKitchenBranding(
  _prev: BrandingActionState,
  formData: FormData
): Promise<BrandingActionState> {
  const { kitchenId, supabase } = await assertAdmin();

  // Logo
  let logoUrl: string | null | undefined;
  const logoFile = formData.get("logo") as File | null;
  if (logoFile && logoFile.size > 0) {
    try {
      const ext = logoFile.name.split(".").pop() ?? "jpg";
      logoUrl = await uploadFileToStorage(
        "kitchen-branding",
        `${kitchenId}/logo.${ext}`,
        logoFile
      );
    } catch {
      return { error: "Error al subir el logo. Intenta de nuevo." };
    }
  } else if (formData.get("remove_logo") === "true") {
    logoUrl = null;
  } else {
    const existing = formData.get("existing_logo_url") as string | null;
    logoUrl = existing || null;
  }

  const primaryColor = (formData.get("primary_color") as string) || "#000000";
  const secondaryColor = (formData.get("secondary_color") as string) || "#ffffff";
  const description = (formData.get("description") as string)?.trim() || null;

  let businessHours: Record<string, { open: string; close: string; closed: boolean }> | null = null;
  const hoursStr = formData.get("business_hours") as string | null;
  if (hoursStr) {
    try {
      businessHours = JSON.parse(hoursStr);
    } catch {
      return { error: "Formato de horarios inválido." };
    }
  }

  const { error } = await supabase
    .from("kitchens")
    .update({
      logo_url: logoUrl,
      primary_color: primaryColor,
      secondary_color: secondaryColor,
      description,
      business_hours: businessHours,
    })
    .eq("id", kitchenId);

  if (error) return { error: `Error al actualizar branding: ${error.message}` };

  revalidatePath("/admin/settings");
  revalidatePath("/admin");
  return { success: true };
}
