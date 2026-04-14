"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import {
  LayoutDashboard,
  ShoppingBag,
  UtensilsCrossed,
  Users,
  Settings,
  Package,
  MoreHorizontal,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Pedidos", icon: ShoppingBag },
  { href: "/admin/menu", label: "Menú", icon: UtensilsCrossed },
  { href: "/admin/inventory", label: "Inventario", icon: Package },
  { href: "/admin/staff", label: "Staff", icon: Users },
  { href: "/admin/settings", label: "Configuración", icon: Settings },
];

const PRIMARY_MOBILE_ITEMS = NAV_ITEMS.slice(0, 4);
const MORE_ITEMS = NAV_ITEMS.slice(4);

export function DesktopSidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="flex-1 p-3 space-y-0.5">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const isActive = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={`
              flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
              transition-colors duration-150
              ${
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }
            `}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileBottomNav() {
  const pathname = usePathname();
  const [showMore, setShowMore] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  const isMoreActive = MORE_ITEMS.some((item) => pathname.startsWith(item.href));

  // Cerrar al tocar fuera
  useEffect(() => {
    if (!showMore) return;
    function handleClickOutside(e: MouseEvent) {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setShowMore(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showMore]);

  // Cerrar al navegar
  useEffect(() => {
    setShowMore(false);
  }, [pathname]);

  return (
    <div ref={moreRef} className="relative">
      {/* Overlay "Más" */}
      {showMore && (
        <div className="absolute bottom-full left-0 right-0 bg-card border-t border-border shadow-lg">
          <div className="flex items-center justify-around px-2 py-3">
            {MORE_ITEMS.map(({ href, label, icon: Icon }) => {
              const isActive = pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`
                    flex flex-col items-center justify-center min-w-[80px] gap-1
                    transition-colors duration-150
                    ${isActive ? "text-primary font-bold" : "text-muted-foreground"}
                  `}
                >
                  <div className={`p-1.5 rounded-lg ${isActive ? "bg-primary/10" : ""}`}>
                    <Icon className="h-5 w-5" strokeWidth={isActive ? 2.5 : 2} />
                  </div>
                  <span className="text-[10px]">{label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Barra principal */}
      <nav className="flex items-center justify-around w-full px-2 py-2">
        {PRIMARY_MOBILE_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`
                flex flex-col items-center justify-center min-w-[56px] min-h-[48px] rounded-lg
                transition-colors duration-150
                ${isActive ? "text-primary font-bold" : "text-muted-foreground hover:text-foreground"}
              `}
            >
              <div className={`p-1 rounded-full ${isActive ? "bg-primary/10" : ""}`}>
                <Icon className="h-5 w-5" strokeWidth={isActive ? 2.5 : 2} />
              </div>
              <span className="text-[10px] mt-1">{label}</span>
            </Link>
          );
        })}

        {/* Botón "Más" */}
        <button
          onClick={() => setShowMore((v) => !v)}
          className={`
            flex flex-col items-center justify-center min-w-[56px] min-h-[48px] rounded-lg
            transition-colors duration-150
            ${isMoreActive || showMore ? "text-primary font-bold" : "text-muted-foreground hover:text-foreground"}
          `}
        >
          <div className={`p-1 rounded-full ${isMoreActive || showMore ? "bg-primary/10" : ""}`}>
            {showMore
              ? <X className="h-5 w-5" strokeWidth={2.5} />
              : <MoreHorizontal className="h-5 w-5" strokeWidth={isMoreActive ? 2.5 : 2} />
            }
          </div>
          <span className="text-[10px] mt-1">Más</span>
        </button>
      </nav>
    </div>
  );
}
