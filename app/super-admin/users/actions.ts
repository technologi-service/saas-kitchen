"use server";

import { revalidatePath } from "next/cache";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import type { UserRole } from "@/lib/supabase/types";

async function assertSuperAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("No autenticado");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "super_admin") throw new Error("No autorizado");
}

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
  await assertSuperAdmin();

  const role = formData.get("role") as UserRole;
  const allowedRoles: UserRole[] = ["admin", "staff", "delivery", "customer"];

  if (!allowedRoles.includes(role)) {
    return { error: "Rol inválido. No se puede asignar super_admin desde aquí." };
  }

  const adminClient = createAdminClient();

  const { error } = await adminClient
    .from("profiles")
    .update({ role })
    .eq("id", userId);

  if (error) return { error: `Error al actualizar rol: ${error.message}` };

  revalidatePath("/super-admin/users");
  return { success: true };
}
