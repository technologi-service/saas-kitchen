import { createClient } from "@/lib/supabase/server";
import { LogoutButton } from "@/app/_components/logout-button";
import { DesktopSidebarNav, MobileBottomNav } from "./_components/sidebar-nav";
import { UtensilsCrossed } from "lucide-react";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let kitchenName = "Mi Cocina";
  let kitchenLogoUrl: string | null = null;

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("kitchen_id")
      .eq("id", user.id)
      .single();

    if (profile?.kitchen_id) {
      const { data: kitchen } = await supabase
        .from("kitchens")
        .select("name, logo_url")
        .eq("id", profile.kitchen_id)
        .single();
      if (kitchen) {
        kitchenName = kitchen.name;
        kitchenLogoUrl = kitchen.logo_url ?? null;
      }
    }
  }

  return (
    <div className="flex min-h-screen flex-col md:flex-row bg-background">
      {/* Mobile Top Bar */}
      <header className="md:hidden flex items-center justify-between p-4 border-b border-border bg-card sticky top-0 z-40">
        <div className="flex items-center gap-2">
          {kitchenLogoUrl ? (
            <img
              src={kitchenLogoUrl}
              alt={kitchenName}
              className="h-7 w-7 rounded-full object-cover shrink-0"
            />
          ) : (
            <UtensilsCrossed className="h-5 w-5 text-primary" />
          )}
          <h2 className="text-sm font-bold text-foreground truncate max-w-[200px]">
            {kitchenName}
          </h2>
        </div>
        <LogoutButton />
      </header>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 border-r border-border bg-card flex-col fixed inset-y-0 left-0 z-50">
        <div className="p-4 flex items-center gap-2 border-b border-border h-16">
          {kitchenLogoUrl ? (
            <img
              src={kitchenLogoUrl}
              alt={kitchenName}
              className="h-8 w-8 rounded-full object-cover shrink-0"
            />
          ) : (
            <UtensilsCrossed className="h-6 w-6 text-primary" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Panel Admin
            </p>
            <h2 className="text-sm font-bold text-foreground truncate mt-0.5">
              {kitchenName}
            </h2>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          <DesktopSidebarNav />
        </div>
        <div className="border-t border-border p-4 mt-auto">
          <LogoutButton />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 pb-24 md:p-8 md:pl-68 w-full min-h-dvh">
        {children}
      </main>

      {/* Mobile Bottom Nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 border-t border-border bg-card z-50 pb-safe">
        <MobileBottomNav />
      </div>
    </div>
  );
}
