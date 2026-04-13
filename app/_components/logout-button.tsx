"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function LogoutButton({ className }: { className?: string }) {
  const router = useRouter();

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/auth/login");
    router.refresh();
  }

  return (
    <button
      onClick={handleLogout}
      className={
        className ??
        "w-full text-left px-3 py-2 rounded text-sm text-foreground/60 hover:bg-foreground/5 hover:text-foreground transition-colors"
      }
    >
      Cerrar sesion
    </button>
  );
}
