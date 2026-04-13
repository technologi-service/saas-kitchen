"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { LayoutDashboard, UtensilsCrossed, Users } from "lucide-react";

const navItems = [
  { href: "/super-admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/super-admin/kitchens", label: "Cocinas", icon: UtensilsCrossed },
  { href: "/super-admin/users", label: "Usuarios", icon: Users },
];

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="space-y-0.5">
      {navItems.map(({ href, label, icon: Icon }) => {
        const isActive =
          pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150",
              isActive
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-foreground/60 hover:bg-primary/8 hover:text-foreground"
            )}
          >
            <Icon
              className={cn("h-4 w-4 shrink-0", isActive && "opacity-100")}
            />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
