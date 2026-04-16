"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { assignDelivery, unassignDelivery } from "../actions";
import type { OrderStatus, OrderWithRelations, PaymentStatus } from "@/lib/supabase/types";
import { Truck, User, MapPin, FileText, Package } from "lucide-react";

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  preparing: "Preparando",
  ready: "Listo",
  picked_up: "Recogido",
  delivered: "Entregado",
  cancelled: "Cancelado",
};

const fmt = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
});

interface OrderDetailDialogProps {
  order: OrderWithRelations | null;
  deliveryPeople: {
    id: string;
    full_name: string | null;
    phone: string | null;
  }[];
  onOpenChange: (open: boolean) => void;
}

export function OrderDetailDialog({
  order,
  deliveryPeople,
  onOpenChange,
}: OrderDetailDialogProps) {
  const [isPending, startTransition] = useTransition();

  if (!order) return null;

  const orderId = order.id;
  const status = order.status as OrderStatus;
  const items = order.order_items ?? [];

  function handleAssignDelivery(deliveryId: string | null) {
    if (!deliveryId) return;
    if (deliveryId === "unassign") {
      startTransition(async () => {
        try {
          await unassignDelivery(orderId);
          toast.success("Repartidor desasignado");
        } catch (e) {
          toast.error(e instanceof Error ? e.message : "Error");
        }
      });
      return;
    }
    startTransition(async () => {
      try {
        await assignDelivery(orderId, deliveryId);
        toast.success("Repartidor asignado. El repartidor debe aceptar el pedido.");
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Error");
      }
    });
  }

  return (
    <Dialog open={!!order} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Pedido #{order.id.slice(0, 8)}
            <Badge variant="outline" className="text-xs font-normal">
              {ORDER_STATUS_LABELS[status]}
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Cliente */}
          <div className="flex items-start gap-3">
            <User className="h-4 w-4 mt-0.5 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">
                {order.customer?.full_name ?? "Cliente"}
              </p>
              {order.customer?.phone && (
                <p className="text-xs text-muted-foreground">
                  {order.customer.phone}
                </p>
              )}
            </div>
          </div>

          {/* Dirección */}
          {order.delivery_address && (
            <div className="flex items-start gap-3">
              <MapPin className="h-4 w-4 mt-0.5 text-muted-foreground" />
              <p className="text-sm">{order.delivery_address}</p>
            </div>
          )}

          {/* Notas */}
          {order.notes && (
            <div className="flex items-start gap-3">
              <FileText className="h-4 w-4 mt-0.5 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">{order.notes}</p>
            </div>
          )}

          <Separator />

          {/* Items del pedido */}
          <div>
            <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
              <Package className="h-4 w-4 text-muted-foreground" />
              Items ({items.length})
            </h4>
            <div className="space-y-2">
              {items.map((item: any) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between text-sm"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground font-mono text-xs w-6">
                      {item.quantity}×
                    </span>
                    <span>{item.product?.name ?? "Producto"}</span>
                  </div>
                  <span className="font-medium">
                    {fmt.format(item.unit_price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
            <Separator className="my-2" />
            <div className="flex items-center justify-between text-sm font-bold">
              <span>Total</span>
              <span>{fmt.format(order.total)}</span>
            </div>

            {/* Estado de pago */}
            <div className="flex items-center justify-between mt-1">
              <span className="text-xs text-muted-foreground">Estado de pago</span>
              <Badge
                variant={
                  (order.payment_status as PaymentStatus) === "paid"
                    ? "default"
                    : (order.payment_status as PaymentStatus) === "failed"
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
            </div>
          </div>

          <Separator />

          {/* Asignación de Delivery */}
          <div>
            <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
              <Truck className="h-4 w-4 text-muted-foreground" />
              Repartidor
            </h4>

            {order.delivery_person ? (
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">
                    {order.delivery_person.full_name}
                  </p>
                  {order.delivery_person.phone && (
                    <p className="text-xs text-muted-foreground">
                      {order.delivery_person.phone}
                    </p>
                  )}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleAssignDelivery("unassign")}
                  disabled={isPending}
                  className="text-xs"
                >
                  Cambiar
                </Button>
              </div>
            ) : deliveryPeople.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">
                  Selecciona un repartidor. Deberá aceptar el pedido desde su app.
                </p>
                <Select onValueChange={handleAssignDelivery} disabled={isPending}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Seleccionar repartidor" />
                  </SelectTrigger>
                  <SelectContent>
                    {deliveryPeople.map((dp) => (
                      <SelectItem key={dp.id} value={dp.id}>
                        {dp.full_name ?? dp.id.slice(0, 8)}
                        {dp.phone ? ` — ${dp.phone}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                No hay repartidores en tu cocina. Invita uno desde Staff.
              </p>
            )}
          </div>

          {/* Fecha */}
          <div className="text-xs text-muted-foreground text-right">
            Creado:{" "}
            {new Date(order.created_at).toLocaleString("es-MX", {
              day: "2-digit",
              month: "long",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
