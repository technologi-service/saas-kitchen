"use server";

import { createClient, createAdminClient } from "@/lib/supabase/server";

/**
 * Verifica que el usuario actual sea super_admin.
 * Lanza error si no cumple. Retorna { userId, adminClient }.
 * Usar en TODAS las Server Actions del módulo super-admin.
 */
export async function assertSuperAdmin() {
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

  if (profile?.role !== "super_admin") {
    throw new Error("No autorizado — se requiere rol super_admin");
  }

  return { userId: user.id, adminClient: createAdminClient() };
}
