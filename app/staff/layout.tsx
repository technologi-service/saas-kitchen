import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

/**
 * Guard de ruta para todo el módulo staff.
 * Cualquier subruta bajo /staff verifica aquí que el usuario sea staff o admin
 * con kitchen asignada — antes de renderizar nada.
 */
export default async function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/auth/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, kitchen_id")
    .eq("id", user.id)
    .single();

  if (
    !profile ||
    !["staff", "admin"].includes(profile.role) ||
    !profile.kitchen_id
  ) {
    redirect("/auth/login");
  }

  // Sin sidebar — interfaz táctil de pantalla completa para cocina
  return <div className="min-h-screen bg-background">{children}</div>;
}
