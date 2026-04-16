"use server";

import { revalidatePath } from "next/cache";
import { assertSuperAdmin } from "@/app/super-admin/actions";
import type { UserRole } from "@/lib/supabase/types";

// ─── Action: Cambiar Rol de Usuario ────────────────────────────────────────────

export type ChangeRoleState = {
  error?: string;
  success?: boolean;
};

export async function changeUserRole(
  userId: string,
  _prev: ChangeRoleState,
  formData: FormData
): Promise<ChangeRoleState> {
  const { adminClient } = await assertSuperAdmin();

  const role = formData.get("role") as UserRole;
  const allowedRoles: UserRole[] = ["admin", "staff", "delivery", "customer"];

  if (!allowedRoles.includes(role)) {
    return { error: "Rol inválido. No se puede asignar super_admin desde aquí." };
  }

  const { error } = await adminClient
    .from("profiles")
    .update({ role })
    .eq("id", userId);

  if (error) return { error: `Error al actualizar rol: ${error.message}` };

  revalidatePath("/super-admin/users");
  return { success: true };
}
