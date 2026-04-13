import { LogoutButton } from "@/app/_components/logout-button";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      <aside className="w-64 border-r border-foreground/10 p-4 flex flex-col">
        <nav className="space-y-1 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-foreground/40 mb-4">
            Mi cocina
          </p>
          <a
            href="/admin/dashboard"
            className="block px-3 py-2 rounded hover:bg-foreground/5 text-sm"
          >
            Dashboard
          </a>
          <a
            href="/admin/orders"
            className="block px-3 py-2 rounded hover:bg-foreground/5 text-sm"
          >
            Pedidos
          </a>
          <a
            href="/admin/menu"
            className="block px-3 py-2 rounded hover:bg-foreground/5 text-sm"
          >
            Menu
          </a>
          <a
            href="/admin/staff"
            className="block px-3 py-2 rounded hover:bg-foreground/5 text-sm"
          >
            Staff
          </a>
          <a
            href="/admin/settings"
            className="block px-3 py-2 rounded hover:bg-foreground/5 text-sm"
          >
            Configuracion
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
