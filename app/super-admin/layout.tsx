import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LogoutButton } from "@/app/_components/logout-button";
import { SidebarNav } from "./_components/sidebar-nav";
import { ChefHat } from "lucide-react";

export default async function SuperAdminLayout({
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
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "super_admin") redirect("/");

  return (
    <div className="flex min-h-dvh bg-background">
      {/* Sidebar */}
      <aside className="w-60 shrink-0 border-r border-border bg-card flex flex-col">
        {/* Brand header */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-border">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-primary shadow-sm">
            <ChefHat className="h-5 w-5 text-primary-foreground" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold leading-tight truncate">Dark Kitchen</p>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-primary mt-0.5">
              Super Admin
            </p>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex-1 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground px-3 pb-2 pt-1">
            Gestión
          </p>
          <SidebarNav />
        </div>

        {/* Logout */}
        <div className="border-t border-border p-3">
          <LogoutButton />
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 min-w-0 overflow-auto p-8">{children}</main>
    </div>
  );
}
