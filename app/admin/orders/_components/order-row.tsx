"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Eye, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import { updateOrderStatus } from "../actions";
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

const STATUS_BADGE_VARIANT: Record<
  OrderStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  pending: "outline",
  confirmed: "secondary",
  preparing: "default",
  ready: "default",
  picked_up: "secondary",
  delivered: "secondary",
  cancelled: "destructive",
};

// Siguiente estado lógico para avanzar el pedido
const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  pending: "confirmed",
  confirmed: "preparing",
  preparing: "ready",
  ready: "picked_up",
  picked_up: "delivered",
};

const NEXT_STATUS_LABELS: Partial<Record<OrderStatus, string>> = {
  pending: "Confirmar",
  confirmed: "Preparar",
  preparing: "Listo",
  ready: "Recoger",
  picked_up: "Entregar",
};

const fmt = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
});

/* eslint-disable @typescript-eslint/no-explicit-any */
interface OrderRowProps {
  order: any;
  deliveryPeople: { id: string; full_name: string | null }[];
  onViewDetail: () => void;
}

export function OrderRow({ order, onViewDetail }: OrderRowProps) {
  const [isPending, startTransition] = useTransition();

  const status = order.status as OrderStatus;
  const nextStatus = NEXT_STATUS[status];
  const nextLabel = NEXT_STATUS_LABELS[status];
  const itemCount = order.order_items?.length ?? 0;

  function handleAdvanceStatus() {
    if (!nextStatus) return;
    startTransition(async () => {
      try {
        await updateOrderStatus(order.id, nextStatus);
        toast.success(`Pedido ${ORDER_STATUS_LABELS[nextStatus].toLowerCase()}`);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Error");
      }
    });
  }

  function handleCancel() {
    if (!confirm("¿Cancelar este pedido?")) return;
    startTransition(async () => {
      try {
        await updateOrderStatus(order.id, "cancelled");
        toast.success("Pedido cancelado");
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Error");
      }
    });
  }

  return (
    <TableRow className={isPending ? "opacity-50" : ""}>
      <TableCell className="font-mono text-xs">
        {order.id.slice(0, 8)}…
      </TableCell>
      <TableCell>
        <div>
          <span className="text-sm font-medium">
            {order.customer?.full_name ?? "—"}
          </span>
          {order.customer?.phone && (
            <p className="text-xs text-muted-foreground">
              {order.customer.phone}
            </p>
          )}
        </div>
      </TableCell>
      <TableCell className="text-sm">{itemCount} items</TableCell>
      <TableCell className="font-medium text-sm">
        {fmt.format(order.total)}
      </TableCell>
      <TableCell>
        <Badge variant={STATUS_BADGE_VARIANT[status]}>
          {ORDER_STATUS_LABELS[status]}
        </Badge>
        {order.payment_status && (
          <Badge
            variant={
              (order.payment_status as PaymentStatus) === "paid"
                ? "default"
                : "outline"
            }
            className="ml-1 text-[10px]"
          >
            {(order.payment_status as PaymentStatus) === "paid"
              ? "💳 Pagado"
              : "⏳ Pago pend."}
          </Badge>
        )}
      </TableCell>
      <TableCell className="text-sm">
        {order.delivery_person?.full_name ?? (
          <span className="text-muted-foreground text-xs">Sin asignar</span>
        )}
      </TableCell>
      <TableCell className="text-muted-foreground text-xs">
        {new Date(order.created_at).toLocaleString("es-MX", {
          day: "2-digit",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        })}
      </TableCell>
      <TableCell className="text-right">
        <div className="flex items-center justify-end gap-1">
          {nextLabel && status !== "delivered" && status !== "cancelled" && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleAdvanceStatus}
              disabled={isPending}
              className="text-xs h-7 px-2"
            >
              {nextLabel}
              <ChevronRight className="h-3 w-3 ml-0.5" />
            </Button>
          )}
          {status !== "delivered" && status !== "cancelled" && (
            <Button
              size="sm"
              variant="ghost"
              onClick={handleCancel}
              disabled={isPending}
              className="text-xs h-7 px-2 text-destructive hover:text-destructive"
            >
              Cancelar
            </Button>
          )}
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            onClick={onViewDetail}
          >
            <Eye className="h-3.5 w-3.5" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}
