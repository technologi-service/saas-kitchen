"use server";

import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/lib/supabase/types";

/**
 * Verifica que el usuario actual sea admin con kitchen_id asignado.
 * Lanza error si no cumple. Retorna { userId, kitchenId }.
 * Usar en TODAS las Server Actions del módulo admin.
 */
export async function assertAdmin() {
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

  if (!profile || profile.role !== "admin") {
    throw new Error("No autorizado — se requiere rol admin");
  }

  if (!profile.kitchen_id) {
    throw new Error("Admin sin cocina asignada");
  }

  return { userId: user.id, kitchenId: profile.kitchen_id, supabase };
}
