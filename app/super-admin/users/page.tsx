import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { assertSuperAdmin } from "../actions";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ChangeRoleForm } from "./_components/change-role-form";
import type { UserRole } from "@/lib/supabase/types";

const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  staff: "Staff",
  delivery: "Repartidor",
  customer: "Cliente",
};

const ROLE_VARIANTS: Record<
  UserRole,
  "default" | "secondary" | "outline" | "destructive"
> = {
  super_admin: "destructive",
  admin: "default",
  staff: "secondary",
  delivery: "outline",
  customer: "outline",
};

export default async function UsersPage() {
  try {
    await assertSuperAdmin();
  } catch {
    redirect("/auth/login");
  }

  const adminClient = createAdminClient();

  const [{ data: profiles }, { data: kitchens }] = await Promise.all([
    adminClient
      .from("profiles")
      .select("id, full_name, role, phone, created_at, kitchen_id")
      .order("created_at", { ascending: false }),
    adminClient.from("kitchens").select("id, name"),
  ]);

  const allProfiles = profiles ?? [];
  const kitchenMap = Object.fromEntries(
    (kitchens ?? []).map((k) => [k.id, k.name])
  );

  const totalUsers = allProfiles.length;
  const byRole = allProfiles.reduce<Record<string, number>>((acc, p) => {
    acc[p.role] = (acc[p.role] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Usuarios</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {totalUsers} usuario{totalUsers !== 1 ? "s" : ""} en la plataforma
        </p>
      </div>

      {/* Resumen por rol */}
      <div className="flex flex-wrap gap-3 mb-6">
        {(Object.keys(ROLE_LABELS) as UserRole[]).map((role) => (
          <div
            key={role}
            className="flex items-center gap-2 border rounded-md px-3 py-1.5 text-sm"
          >
            <Badge variant={ROLE_VARIANTS[role]}>{ROLE_LABELS[role]}</Badge>
            <span className="font-medium">{byRole[role] ?? 0}</span>
          </div>
        ))}
      </div>

      <div className="border rounded-lg">
        {allProfiles.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            No hay usuarios registrados.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Cocina</TableHead>
                <TableHead>Rol actual</TableHead>
                <TableHead>Teléfono</TableHead>
                <TableHead>Registrado</TableHead>
                <TableHead>Cambiar rol</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {allProfiles.map((profile) => {
                const kitchenName = profile.kitchen_id
                  ? (kitchenMap[profile.kitchen_id] ?? null)
                  : null;
                return (
                  <TableRow key={profile.id}>
                    <TableCell className="font-medium">
                      {profile.full_name ?? (
                        <span className="text-muted-foreground italic">
                          Sin nombre
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {kitchenName ?? "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={ROLE_VARIANTS[profile.role as UserRole]}>
                        {ROLE_LABELS[profile.role as UserRole]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {profile.phone ?? "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {new Date(profile.created_at).toLocaleDateString("es-MX", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </TableCell>
                    <TableCell>
                      <ChangeRoleForm
                        userId={profile.id}
                        currentRole={profile.role as UserRole}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
