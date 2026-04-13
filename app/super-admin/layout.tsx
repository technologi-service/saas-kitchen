import { LogoutButton } from "@/app/_components/logout-button";

export default function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      <aside className="w-64 border-r border-foreground/10 p-4 flex flex-col">
        <nav className="space-y-1 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-foreground/40 mb-4">
            Super Admin
          </p>
          <a
            href="/super-admin/dashboard"
            className="block px-3 py-2 rounded hover:bg-foreground/5 text-sm"
          >
            Dashboard
          </a>
          <a
            href="/super-admin/kitchens"
            className="block px-3 py-2 rounded hover:bg-foreground/5 text-sm"
          >
            Cocinas
          </a>
        </nav>
        <div className="border-t border-foreground/10 pt-3">
          <LogoutButton />
        </div>
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
