import { redirect } from "next/navigation";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/server";
import { assertSuperAdmin } from "../actions";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  UtensilsCrossed,
  ShoppingBag,
  BadgeCheck,
  DollarSign,
  Users,
  CreditCard,
} from "lucide-react";
import type { KitchenStatus, KitchenPlan, OrderStatus } from "@/lib/supabase/types";

const STATUS_VARIANTS: Record<
  KitchenStatus,
  "default" | "secondary" | "destructive"
> = {
  active: "default",
  inactive: "secondary",
  suspended: "destructive",
};
const STATUS_LABELS: Record<KitchenStatus, string> = {
  active: "Activa",
  inactive: "Inactiva",
  suspended: "Suspendida",
};
const PLAN_LABELS: Record<KitchenPlan, string> = {
  free: "Gratis",
  starter: "Starter",
  pro: "Pro",
  enterprise: "Enterprise",
};
const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  preparing: "Preparando",
  ready: "Listo",
  picked_up: "Recogido",
  delivered: "Entregado",
  cancelled: "Cancelado",
};

const fmt = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

export default async function SuperAdminDashboard() {
  try {
    await assertSuperAdmin();
  } catch {
    redirect("/auth/login");
  }

  const adminClient = createAdminClient();

  const [{ data: kitchens }, { data: orders }, { data: profiles }] =
    await Promise.all([
      adminClient
        .from("kitchens")
        .select("id, name, plan, status, stripe_subscription_id, created_at")
        .order("created_at", { ascending: false }),
      adminClient.from("orders").select("id, total, status, kitchen_id"),
      adminClient.from("profiles").select("id, role"),
    ]);

  const allKitchens = kitchens ?? [];
  const allOrders = orders ?? [];
  const allProfiles = profiles ?? [];

  // Métricas principales
  const totalKitchens = allKitchens.length;
  const activeKitchens = allKitchens.filter((k) => k.status === "active").length;
  const suspendedKitchens = allKitchens.filter((k) => k.status === "suspended").length;
  const kitchensWithStripe = allKitchens.filter((k) => k.stripe_subscription_id).length;
  const totalOrders = allOrders.length;
  const totalUsers = allProfiles.length;
  const totalRevenue = allOrders
    .filter((o) => o.status === "delivered")
    .reduce((sum, o) => sum + (o.total ?? 0), 0);

  // Distribución por plan
  const byPlan: Record<KitchenPlan, number> = {
    free: 0,
    starter: 0,
    pro: 0,
    enterprise: 0,
  };
  allKitchens.forEach((k) => {
    if (k.plan in byPlan) byPlan[k.plan as KitchenPlan]++;
  });

  // Distribución de órdenes por status (solo las no-delivered y no-cancelled)
  const activeOrderStatuses: OrderStatus[] = ["pending", "confirmed", "preparing", "ready", "picked_up"];
  const ordersByStatus = activeOrderStatuses
    .map((s) => ({
      status: s,
      count: allOrders.filter((o) => o.status === s).length,
    }))
    .filter((s) => s.count > 0);

  const recentKitchens = allKitchens.slice(0, 8);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Dashboard Global</h1>

      {/* Métricas principales */}
      <div className="grid grid-cols-2 gap-4 mb-6 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Cocinas</CardTitle>
            <div className="rounded-lg bg-primary/10 p-1.5">
              <UtensilsCrossed className="h-4 w-4 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalKitchens}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {activeKitchens} activa{activeKitchens !== 1 ? "s" : ""}
              {suspendedKitchens > 0 && ` · ${suspendedKitchens} suspendida${suspendedKitchens !== 1 ? "s" : ""}`}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Suscripciones Stripe</CardTitle>
            <div className="rounded-lg bg-accent/10 p-1.5">
              <CreditCard className="h-4 w-4 text-accent" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kitchensWithStripe}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {totalKitchens - kitchensWithStripe} sin suscripción
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Pedidos</CardTitle>
            <div className="rounded-lg bg-chart-4/10 p-1.5">
              <ShoppingBag className="h-4 w-4 text-chart-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalOrders}</div>
            <p className="text-xs text-muted-foreground mt-1">en todo el sistema</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Ventas Totales</CardTitle>
            <div className="rounded-lg bg-chart-5/10 p-1.5">
              <DollarSign className="h-4 w-4 text-chart-5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{fmt.format(totalRevenue)}</div>
            <p className="text-xs text-muted-foreground mt-1">pedidos entregados</p>
          </CardContent>
        </Card>
      </div>

      {/* Fila secundaria */}
      <div className="grid grid-cols-1 gap-4 mb-8 lg:grid-cols-3">
        {/* Distribución por plan */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <BadgeCheck className="h-4 w-4 text-muted-foreground" />
              Distribución por Plan
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {(["starter", "pro", "enterprise"] as KitchenPlan[]).map((plan) => (
              <div key={plan} className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">{PLAN_LABELS[plan]}</span>
                <div className="flex items-center gap-2">
                  <div
                    className="h-1.5 rounded-full bg-foreground/20"
                    style={{
                      width: `${totalKitchens > 0 ? (byPlan[plan] / totalKitchens) * 80 : 0}px`,
                      minWidth: "4px",
                    }}
                  />
                  <span className="text-sm font-medium w-6 text-right">
                    {byPlan[plan]}
                  </span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Usuarios totales */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              Usuarios en la plataforma
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{totalUsers}</div>
            <Link
              href="/super-admin/users"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors mt-1 block"
            >
              Ver todos los usuarios →
            </Link>
          </CardContent>
        </Card>

        {/* Pedidos activos por estado */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-muted-foreground" />
              Pedidos en curso
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {ordersByStatus.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin pedidos activos.</p>
            ) : (
              ordersByStatus.map(({ status, count }) => (
                <div key={status} className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    {ORDER_STATUS_LABELS[status as OrderStatus]}
                  </span>
                  <span className="text-sm font-medium">{count}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Cocinas recientes */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Cocinas recientes</h2>
          <Link
            href="/super-admin/kitchens"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Ver todas →
          </Link>
        </div>
        <div className="border rounded-lg">
          {recentKitchens.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              No hay cocinas registradas.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Stripe</TableHead>
                  <TableHead>Registrada</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentKitchens.map((kitchen) => (
                  <TableRow key={kitchen.id}>
                    <TableCell className="font-medium">
                      <Link
                        href={`/super-admin/kitchens/${kitchen.id}`}
                        className="hover:underline"
                      >
                        {kitchen.name}
                      </Link>
                    </TableCell>
                    <TableCell>{PLAN_LABELS[kitchen.plan as KitchenPlan]}</TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANTS[kitchen.status as KitchenStatus]}>
                        {STATUS_LABELS[kitchen.status as KitchenStatus]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {kitchen.stripe_subscription_id ? (
                        <Badge variant="outline" className="text-xs">
                          Activa
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {new Date(kitchen.created_at).toLocaleDateString("es-MX", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </div>
    </div>
  );
}
