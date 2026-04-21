import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { UserRole } from "@/lib/supabase/types";

const ROLE_PREFIXES: Record<string, UserRole> = {
  "/super-admin": "super_admin",
  "/admin": "admin",
  "/kds": "staff",
  "/delivery": "delivery",
};

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresca la sesion (obligatorio en middleware)
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // Rutas publicas — dejar pasar
  const publicPaths = ["/auth", "/api/webhooks", "/customer", "/onboarding"];
  if (publicPaths.some((p) => pathname.startsWith(p))) {
    return response;
  }

  // Menu publico de clientes — dejar pasar
  if (pathname.startsWith("/menu")) {
    return response;
  }

  // Si no esta autenticado y accede a ruta protegida → login
  if (!user) {
    const requiredPrefix = Object.keys(ROLE_PREFIXES).find((p) =>
      pathname.startsWith(p)
    );
    if (requiredPrefix) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/auth/login";
      loginUrl.searchParams.set("redirectTo", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return response;
  }

  // Obtener perfil del usuario
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, kitchen_id")
    .eq("id", user.id)
    .single();

  // Estado fantasma: autenticado pero sin perfil
  if (!profile) {
    if (pathname === "/auth/error") return response;
    const errorUrl = request.nextUrl.clone();
    errorUrl.pathname = "/auth/error";
    return NextResponse.redirect(errorUrl);
  }

  const userRole = profile.role as UserRole;

  // Verificar acceso por prefijo de ruta
  for (const [prefix, requiredRole] of Object.entries(ROLE_PREFIXES)) {
    if (pathname.startsWith(prefix)) {
      if (userRole !== requiredRole) {
        return NextResponse.redirect(
          new URL(getRoleHomePath(userRole), request.url)
        );
      }

      // Para admin: verificar cocina asignada y activa
      if (requiredRole === "admin") {
        if (!profile.kitchen_id) {
          // Sin cocina → redirigir a setup (evitar loop en settings)
          if (!pathname.startsWith("/admin/settings")) {
            const settingsUrl = request.nextUrl.clone();
            settingsUrl.pathname = "/admin/settings";
            return NextResponse.redirect(settingsUrl);
          }
        } else {
          const { data: kitchen } = await supabase
            .from("kitchens")
            .select("status")
            .eq("id", profile.kitchen_id)
            .single();

          if (kitchen?.status !== "active") {
            const suspendedUrl = request.nextUrl.clone();
            suspendedUrl.pathname = "/auth/suspended";
            return NextResponse.redirect(suspendedUrl);
          }
        }
      }

      break;
    }
  }

  return response;
}

function getRoleHomePath(role: UserRole): string {
  switch (role) {
    case "super_admin":
      return "/super-admin/dashboard";
    case "admin":
      return "/admin/dashboard";
    case "staff":
      return "/kds";
    case "delivery":
      return "/delivery";
    case "customer":
      return "/";
    default:
      return "/";
  }
}

export const config = {
  matcher: [
    /*
     * Aplica middleware a todas las rutas excepto:
     * - _next/static (archivos estaticos)
     * - _next/image (optimizacion de imagenes)
     * - favicon.ico, robots.txt, sitemap.xml
     * - archivos con extension (ej: .svg, .png)
     */
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
