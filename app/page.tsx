import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/lib/supabase/types";

const ROLE_REDIRECT: Record<UserRole, string> = {
  super_admin: "/super-admin/dashboard",
  admin: "/admin/dashboard",
  staff: "/kds",
  delivery: "/delivery",
  customer: "/customer/orders",
};

export default async function Home() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile) {
    redirect("/auth/error");
  }

  redirect(ROLE_REDIRECT[profile.role] ?? "/auth/login");
}
