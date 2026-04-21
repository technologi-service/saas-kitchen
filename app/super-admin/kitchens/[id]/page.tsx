import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/server";
import { assertSuperAdmin } from "../../actions";
import { KitchenEditForm } from "./_components/kitchen-edit-form";
import { PlanForm } from "./_components/plan-form";
import { StatusActions } from "./_components/status-actions";
import { DeleteKitchenButton } from "./_components/delete-kitchen-button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ChevronLeft, Users } from "lucide-react";
import type { KitchenStatus, KitchenPlan, UserRole } from "@/lib/supabase/types";

const STATUS_LABELS: Record<KitchenStatus, string> = {
  active: "Activa",
  inactive: "Inactiva",
  suspended: "Suspendida",
};
const STATUS_VARIANTS: Record<KitchenStatus, "default" | "secondary" | "destructive"> = {
  active: "default",
  inactive: "secondary",
  suspended: "destructive",
};
const PLAN_LABELS: Record<KitchenPlan, string> = {
  free: "Gratis",
  starter: "Starter",
  pro: "Pro",
  enterprise: "Enterprise",
};

interface Props {
  params: Promise<{ id: string }>;
}

export default async function KitchenDetailPage({ params }: Props) {
  try {
    await assertSuperAdmin();
  } catch {
    redirect("/auth/login");
  }

  const { id } = await params;
  const adminClient = createAdminClient();

  const [{ data: kitchen }, { data: staff }] = await Promise.all([
    adminClient.from("kitchens").select("*").eq("id", id).single(),
    adminClient
      .from("profiles")
      .select("id, full_name, role, phone, created_at")
      .eq("kitchen_id", id)
      .order("role")
      .order("created_at"),
  ]);

  if (!kitchen) notFound();

  const kitchenStaff = staff ?? [];

  return (
    <div className="max-w-2xl">
      {/* Breadcrumb */}
      <Link
        href="/super-admin/kitchens"
        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
      >
        <ChevronLeft className="h-4 w-4 mr-1" />
        Volver a cocinas
      </Link>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">{kitchen.name}</h1>
          <p className="text-muted-foreground text-sm font-mono mt-1">
            /{kitchen.slug}
          </p>
        </div>
        <Badge variant={STATUS_VARIANTS[kitchen.status]}>
          {STATUS_LABELS[kitchen.status]}
        </Badge>
      </div>

      {/* Editar datos básicos */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Información general
        </h2>
        <KitchenEditForm kitchen={kitchen} />
      </section>

      <Separator className="my-8" />

      {/* Plan & Suscripción */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Plan & Suscripción
          </h2>
          <Badge variant="outline">{PLAN_LABELS[kitchen.plan]}</Badge>
        </div>

        {kitchen.stripe_subscription_id && (
          <p className="text-xs text-muted-foreground font-mono">
            Stripe Sub: {kitchen.stripe_subscription_id}
          </p>
        )}

        <PlanForm kitchenId={kitchen.id} currentPlan={kitchen.plan} />
      </section>

      <Separator className="my-8" />

      {/* Estado */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Estado de la cocina
        </h2>
        <StatusActions kitchen={kitchen} />
      </section>

      <Separator className="my-8" />

      {/* Equipo */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Equipo ({kitchenStaff.length})
          </h2>
        </div>
        {kitchenStaff.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No hay usuarios asignados a esta cocina.
          </p>
        ) : (
          <div className="border rounded-lg divide-y">
            {kitchenStaff.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium">
                    {member.full_name ?? (
                      <span className="text-muted-foreground italic">Sin nombre</span>
                    )}
                  </p>
                  {member.phone && (
                    <p className="text-xs text-muted-foreground">{member.phone}</p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <Badge
                    variant={
                      member.role === "admin"
                        ? "default"
                        : member.role === "staff"
                        ? "secondary"
                        : "outline"
                    }
                  >
                    {
                      ({
                        super_admin: "Super Admin",
                        admin: "Admin",
                        staff: "Staff",
                        delivery: "Repartidor",
                        customer: "Cliente",
                      } as Record<UserRole, string>)[member.role as UserRole]
                    }
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {new Date(member.created_at).toLocaleDateString("es-MX", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <Separator className="my-8" />

      {/* Zona de peligro */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-destructive">
          Zona de peligro
        </h2>
        <div className="border border-destructive/30 rounded-lg p-4 bg-destructive/5">
          <p className="text-sm text-muted-foreground mb-4">
            Eliminar la cocina cancela la suscripción en Stripe y borra todos
            sus datos permanentemente. Esta acción no se puede deshacer.
          </p>
          <DeleteKitchenButton kitchenId={kitchen.id} kitchenName={kitchen.name} />
        </div>
      </section>
    </div>
  );
}
