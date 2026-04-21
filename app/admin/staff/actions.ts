"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/app/admin/actions";
import { createAdminClient } from "@/lib/supabase/server";
import { uploadFileToStorage } from "@/lib/supabase/storage";
import type { UserRole } from "@/lib/supabase/types";

export type StaffActionState = {
  error?: string;
  success?: boolean;
};

const ALLOWED_ROLES: UserRole[] = ["staff", "delivery"];

/**
 * Invita a un nuevo miembro de staff vía Supabase Auth.
 * Crea registro en pending_invitations y envía email.
 */
export async function inviteStaffMember(
  _prev: StaffActionState,
  formData: FormData
): Promise<StaffActionState> {
  const { userId, kitchenId } = await assertAdmin();

  const email = (formData.get("email") as string)?.trim();
  const role = formData.get("role") as UserRole;

  if (!email) return { error: "El email es requerido." };
  if (!role || !ALLOWED_ROLES.includes(role)) {
    return { error: "Rol inválido. Usa 'staff' o 'delivery'." };
  }

  const adminClient = createAdminClient();

  // Verificar que no exista una invitación activa para ese email
  const { data: existingInvite } = await adminClient
    .from("pending_invitations")
    .select("id, used_at, expires_at")
    .eq("kitchen_id", kitchenId)
    .eq("email", email)
    .is("used_at", null)
    .gt("expires_at", new Date().toISOString())
    .limit(1)
    .maybeSingle();

  if (existingInvite) {
    return { error: "Ya existe una invitación activa para este email." };
  }

  // Crear invitación
  const { data: invitation, error: invError } = await adminClient
    .from("pending_invitations")
    .insert({
      kitchen_id: kitchenId,
      role,
      email,
      invited_by: userId,
    })
    .select("token")
    .single();

  if (invError || !invitation) {
    return { error: "Error al crear la invitación." };
  }

  // Enviar email de invitación via Supabase Auth
  const redirectTo = `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback?next=/onboarding/${invitation.token}`;

  const { error: authError } = await adminClient.auth.admin.inviteUserByEmail(
    email,
    { redirectTo }
  );

  if (authError) {
    // Limpiar invitación si el email falla
    await adminClient
      .from("pending_invitations")
      .delete()
      .eq("token", invitation.token);

    return { error: "Error al enviar el email de invitación." };
  }

  revalidatePath("/admin/staff");
  return { success: true };
}

/**
 * Desvincula un miembro del staff de la cocina.
 * No elimina la cuenta — solo resetea kitchen_id y role.
 */
export async function removeStaffMember(profileId: string) {
  const { kitchenId, supabase } = await assertAdmin();

  // Verificar que el profile pertenece a nuestra cocina
  const { data: profile } = await supabase
    .from("profiles")
    .select("kitchen_id, role")
    .eq("id", profileId)
    .single();

  if (!profile || profile.kitchen_id !== kitchenId) {
    throw new Error("Este usuario no pertenece a tu cocina.");
  }

  if (profile.role === "admin") {
    throw new Error("No puedes remover al admin de la cocina.");
  }

  // Usar admin client para bypassar RLS de update en profiles
  const adminClient = createAdminClient();
  const { error } = await adminClient
    .from("profiles")
    .update({ kitchen_id: null, role: "customer" })
    .eq("id", profileId);

  if (error) throw new Error(error.message);

  revalidatePath("/admin/staff");
}

/**
 * Actualiza el avatar de un miembro del staff.
 * Solo el admin de la cocina puede actualizar avatares de su equipo.
 */
export async function updateStaffAvatar(memberId: string, file: File): Promise<void> {
  const { kitchenId, supabase } = await assertAdmin();

  // Verificar que el miembro pertenece a nuestra cocina
  const { data: profile } = await supabase
    .from("profiles")
    .select("kitchen_id")
    .eq("id", memberId)
    .single();

  if (!profile || profile.kitchen_id !== kitchenId) {
    throw new Error("Este usuario no pertenece a tu cocina.");
  }

  const ext = file.name.split(".").pop() ?? "jpg";
  const avatarUrl = await uploadFileToStorage(
    "avatars",
    `${memberId}/avatar.${ext}`,
    file
  );

  const adminClient = createAdminClient();
  const { error } = await adminClient
    .from("profiles")
    .update({ avatar_url: avatarUrl })
    .eq("id", memberId);

  if (error) throw new Error(error.message);

  revalidatePath("/admin/staff");
}
