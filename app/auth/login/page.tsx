"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { UserRole } from "@/lib/supabase/types";

const ROLE_REDIRECT: Record<UserRole, string> = {
  super_admin: "/super-admin/dashboard",
  admin: "/admin/dashboard",
  staff: "/kds",
  delivery: "/delivery",
  customer: "/customer/orders",
};

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      setError(
        signInError.message === "Invalid login credentials"
          ? "Email o contraseña incorrectos"
          : signInError.message
      );
      setLoading(false);
      return;
    }

    // Obtener perfil para saber el rol
    const { data: { user } } = await supabase.auth.getUser();
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, kitchen_id")
      .eq("id", user?.id ?? "")
      .single();

    if (!profile) {
      router.push("/auth/error");
      return;
    }

    const searchParams = new URLSearchParams(window.location.search);
    const redirectTo = searchParams.get("redirectTo");

    router.push(redirectTo ?? ROLE_REDIRECT[profile.role] ?? "/");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold">Iniciar sesion</h1>
        <p className="text-sm text-foreground/60 mt-1">Accede a tu cocina</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 text-sm text-red-600 bg-red-50 rounded-lg border border-red-200">
            {error}
          </div>
        )}

        <div className="space-y-1">
          <label htmlFor="email" className="text-sm font-medium">
            Email
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            className="w-full px-3 py-2 border border-foreground/20 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-foreground/30 bg-background"
            placeholder="tu@email.com"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="password" className="text-sm font-medium">
            Contraseña
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            className="w-full px-3 py-2 border border-foreground/20 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-foreground/30 bg-background"
            placeholder="••••••••"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 bg-foreground text-background text-sm font-medium rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity"
        >
          {loading ? "Iniciando sesion..." : "Iniciar sesion"}
        </button>
      </form>

      <p className="text-center text-sm text-foreground/60">
        {"¿No tienes cuenta? "}
        <a href="/auth/register" className="font-medium text-foreground underline">
          Registrate
        </a>
      </p>
    </div>
  );
}
