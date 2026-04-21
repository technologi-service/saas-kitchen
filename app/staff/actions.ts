"use server";

import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/lib/supabase/types";

const ALLOWED_ROLES: UserRole[] = ["staff", "admin"];

/**
 * Guard compartido para todas las Server Actions del módulo staff.
 * Acepta staff Y admin (admin puede operar la cocina también).
 * Lanza error si el usuario no cumple — nunca retorna undefined.
 */
export async function assertStaff() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("No autenticado");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, kitchen_id")
    .eq("id", user.id)
    .single<{ role: UserRole; kitchen_id: string | null }>();

  if (!profile || !ALLOWED_ROLES.includes(profile.role)) {
    throw new Error("No autorizado — se requiere rol staff o admin");
  }

  if (!profile.kitchen_id) {
    throw new Error("Usuario sin cocina asignada");
  }

  return {
    userId: user.id,
    kitchenId: profile.kitchen_id,
    role: profile.role,
    supabase,
  };
}
