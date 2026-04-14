import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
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
  ShoppingBag,
  DollarSign,
  Package,
  Users,
  Clock,
} from "lucide-react";
import type { OrderStatus, PaymentStatus } from "@/lib/supabase/types";

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  preparing: "Preparando",
  ready: "Listo",
  picked_up: "Recogido",
  delivered: "Entregado",
  cancelled: "Cancelado",
};

const STATUS_BADGE_VARIANT: Record<OrderStatus, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "outline",
  confirmed: "secondary",
  preparing: "default",
  ready: "default",
  picked_up: "secondary",
  delivered: "secondary",
  cancelled: "destructive",
};

const fmt = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
});

export default async function AdminDashboard() {
  const supabase = await createClient();

  // Obtener kitchen_id del admin
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("kitchen_id")
    .eq("id", user.id)
    .single();

  if (!profile?.kitchen_id) return null;

  const kitchenId = profile.kitchen_id;

  // Fecha inicio del día (UTC)
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  // Fecha inicio del mes
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  // Queries paralelas (async-parallel)
  const [
    { data: allOrders },
    { data: todayOrders },
    { data: products },
    { data: staff },
  ] = await Promise.all([
    supabase
      .from("orders")
      .select("id, total, status, payment_status, customer_id, created_at")
      .eq("kitchen_id", kitchenId)
      .gte("created_at", monthStart.toISOString())
      .order("created_at", { ascending: false }),
    supabase
      .from("orders")
      .select("id, total, status, payment_status, created_at")
      .eq("kitchen_id", kitchenId)
      .gte("created_at", todayStart.toISOString()),
    supabase
      .from("products")
      .select("id, available")
      .eq("kitchen_id", kitchenId),
    supabase
      .from("profiles")
      .select("id, role")
      .eq("kitchen_id", kitchenId)
      .in("role", ["admin", "staff", "delivery"]),
  ]);

  const orders = allOrders ?? [];
  const todayOrdersList = todayOrders ?? [];
  const productsList = products ?? [];
  const staffList = staff ?? [];

  // Métricas
  const ordersToday = todayOrdersList.length;
  const monthlyRevenue = orders
    .filter((o) => o.status === "delivered")
    .reduce((sum, o) => sum + (o.total ?? 0), 0);
  const activeProducts = productsList.filter((p) => p.available).length;
  const totalProducts = productsList.length;
  const staffCount = staffList.length;

  // Pedidos activos por estado
  const activeStatuses: OrderStatus[] = [
    "pending",
    "confirmed",
    "preparing",
    "ready",
    "picked_up",
  ];
  const activeOrdersByStatus = activeStatuses
    .map((s) => ({
      status: s,
      count: todayOrdersList.filter((o) => o.status === s).length,
    }))
    .filter((s) => s.count > 0);

  // Últimos 10 pedidos
  const recentOrders = orders.slice(0, 10);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>

      {/* Métricas principales */}
      <div className="grid grid-cols-2 gap-4 mb-6 lg:grid-cols-4">
        <Link href="/admin/orders" className="block group">
          <Card className="transition-colors group-hover:border-primary/50 group-hover:bg-primary/5 cursor-pointer">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Pedidos hoy
              </CardTitle>
              <div className="rounded-lg bg-primary/10 p-1.5">
                <ShoppingBag className="h-4 w-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{ordersToday}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {activeOrdersByStatus.reduce((s, o) => s + o.count, 0)} en curso
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/orders" className="block group">
          <Card className="transition-colors group-hover:border-chart-4/50 group-hover:bg-chart-4/5 cursor-pointer">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Ventas del mes
              </CardTitle>
              <div className="rounded-lg bg-chart-4/10 p-1.5">
                <DollarSign className="h-4 w-4 text-chart-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{fmt.format(monthlyRevenue)}</div>
              <p className="text-xs text-muted-foreground mt-1">pedidos entregados</p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/menu" className="block group">
          <Card className="transition-colors group-hover:border-chart-5/50 group-hover:bg-chart-5/5 cursor-pointer">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Productos
              </CardTitle>
              <div className="rounded-lg bg-chart-5/10 p-1.5">
                <Package className="h-4 w-4 text-chart-5" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{activeProducts}</div>
              <p className="text-xs text-muted-foreground mt-1">
                de {totalProducts} disponibles
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/staff" className="block group">
          <Card className="transition-colors group-hover:border-accent/50 group-hover:bg-accent/5 cursor-pointer">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Staff
              </CardTitle>
              <div className="rounded-lg bg-accent/10 p-1.5">
                <Users className="h-4 w-4 text-accent" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{staffCount}</div>
              <p className="text-xs text-muted-foreground mt-1">miembros activos</p>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Pedidos activos hoy */}
      {activeOrdersByStatus.length > 0 && (
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              Pedidos activos hoy
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              {activeOrdersByStatus.map(({ status, count }) => (
                <div
                  key={status}
                  className="flex items-center gap-2 rounded-lg border border-border px-3 py-2"
                >
                  <span className="text-sm text-muted-foreground">
                    {ORDER_STATUS_LABELS[status]}
                  </span>
                  <span className="text-sm font-bold">{count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pedidos recientes */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Pedidos recientes</h2>
          <Link
            href="/admin/orders"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Ver todos →
          </Link>
        </div>
        <div className="border rounded-lg shadow-sm overflow-x-auto">
          {recentOrders.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              No hay pedidos este mes.
            </div>
          ) : (
            <Table className="min-w-[600px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Pedido</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Pago</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Fecha</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-mono text-xs">
                      {order.id.slice(0, 8)}…
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_BADGE_VARIANT[order.status as OrderStatus]}>
                        {ORDER_STATUS_LABELS[order.status as OrderStatus]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          order.payment_status === "paid"
                            ? "default"
                            : order.payment_status === "failed"
                              ? "destructive"
                              : "outline"
                        }
                        className="text-xs"
                      >
                        {(order.payment_status as PaymentStatus) === "paid"
                          ? "Pagado"
                          : (order.payment_status as PaymentStatus) === "failed"
                            ? "Fallido"
                            : (order.payment_status as PaymentStatus) === "refunded"
                              ? "Reembolsado"
                              : "Pendiente"}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">
                      {fmt.format(order.total)}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {new Date(order.created_at).toLocaleString("es-MX", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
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
