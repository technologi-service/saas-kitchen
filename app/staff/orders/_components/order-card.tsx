"use client";

import { useTransition } from "react";
import { Clock, User, FileText, ChevronRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { advanceOrderStatus } from "../actions";
import type { OrderWithRelations, OrderStatus } from "@/lib/supabase/types";

interface StatusConfig {
  label: string;
  cardBg: string;
  nextLabel: string | null;
}

const STATUS_CONFIG: Record<OrderStatus, StatusConfig> = {
  pending: {
    label: "Nuevo",
    cardBg: "bg-yellow-50 dark:bg-yellow-950/20",
    nextLabel: "Confirmar pedido",
  },
  confirmed: {
    label: "Confirmado",
    cardBg: "bg-blue-50 dark:bg-blue-950/20",
    nextLabel: "Iniciar preparación",
  },
  preparing: {
    label: "Preparando",
    cardBg: "bg-orange-50 dark:bg-orange-950/20",
    nextLabel: "Marcar listo",
  },
  ready: {
    label: "Listo para entrega",
    cardBg: "bg-green-50 dark:bg-green-950/20",
    nextLabel: null,
  },
  picked_up: { label: "Recogido", cardBg: "", nextLabel: null },
  delivered: { label: "Entregado", cardBg: "", nextLabel: null },
  cancelled: { label: "Cancelado", cardBg: "", nextLabel: null },
};

function elapsedLabel(date: string): { text: string; urgent: boolean } {
  const diffSec = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  const urgent = diffSec > 10 * 60; // urgente si >10 min
  if (diffSec < 60) return { text: `${diffSec}s`, urgent };
  if (diffSec < 3600) return { text: `${Math.floor(diffSec / 60)}min`, urgent };
  return { text: `${Math.floor(diffSec / 3600)}h`, urgent };
}

interface OrderCardProps {
  order: OrderWithRelations;
  highlight?: boolean;
}

export function OrderCard({ order, highlight }: OrderCardProps) {
  const [isPending, startTransition] = useTransition();
  const config = STATUS_CONFIG[order.status];
  const elapsed = elapsedLabel(order.created_at);
  const totalItems = order.order_items.reduce((sum, i) => sum + i.quantity, 0);
  const isUrgent = elapsed.urgent && order.status === "pending";
  const shortId = order.id.slice(-6).toUpperCase();

  function handleAdvance() {
    startTransition(async () => {
      try {
        await advanceOrderStatus(order.id);
        toast.success(`Pedido #${shortId} avanzado correctamente`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Error al actualizar");
      }
    });
  }

  return (
    <div
      className={`
        rounded-xl border shadow-sm flex flex-col gap-3 p-3.5 transition-all duration-300
        ${config.cardBg}
        ${isPending ? "opacity-60 pointer-events-none scale-[0.99]" : ""}
        ${isUrgent ? "border-red-400 ring-2 ring-red-300 ring-offset-1" : "border-border"}
        ${highlight ? "ring-2 ring-primary ring-offset-2 animate-bounce-once" : ""}
      `}
    >
      {/* Header: ID + badge urgente */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-mono font-bold text-foreground/70">
          #{shortId}
        </span>
        <div className="flex items-center gap-1.5">
          {isUrgent && (
            <span className="text-[10px] font-bold bg-red-500 text-white px-1.5 py-0.5 rounded animate-pulse">
              URGENTE
            </span>
          )}
        </div>
      </div>

      {/* Cliente */}
      <div className="flex items-center gap-1.5 text-sm">
        <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
        <span className="font-semibold truncate">
          {order.customer?.full_name ?? "Cliente"}
        </span>
      </div>

      {/* Items del pedido */}
      <div className="space-y-1.5 border-t border-border/50 pt-2">
        {order.order_items.map((item) => (
          <div key={item.id} className="flex items-start gap-2 text-sm">
            <span className="font-black text-primary w-5 shrink-0 text-base leading-tight">
              {item.quantity}×
            </span>
            <div className="flex-1 min-w-0">
              <p className="font-medium leading-tight truncate">
                {item.product?.name ?? "Producto"}
              </p>
              {item.notes && (
                <p className="text-[11px] text-muted-foreground italic mt-0.5">
                  &ldquo;{item.notes}&rdquo;
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Notas generales del pedido */}
      {order.notes && (
        <div className="flex items-start gap-1.5 text-xs bg-background/60 rounded-lg px-2.5 py-2 border border-border/50">
          <FileText className="h-3.5 w-3.5 mt-0.5 shrink-0 text-muted-foreground" />
          <span className="text-muted-foreground">{order.notes}</span>
        </div>
      )}

      {/* Footer: tiempo + total */}
      <div className="flex items-center justify-between text-xs text-muted-foreground border-t border-border/50 pt-2">
        <div className="flex items-center gap-1">
          <Clock className={`h-3 w-3 ${elapsed.urgent ? "text-red-500" : ""}`} />
          <span className={elapsed.urgent ? "text-red-500 font-semibold" : ""}>
            {elapsed.text}
          </span>
          <span className="text-border mx-1">·</span>
          <span>
            {totalItems} ítem{totalItems !== 1 ? "s" : ""}
          </span>
        </div>
        <span className="font-bold text-foreground">${order.total.toFixed(2)}</span>
      </div>

      {/* Botón de avance */}
      {config.nextLabel && (
        <button
          onClick={handleAdvance}
          disabled={isPending}
          className="
            w-full flex items-center justify-center gap-2
            px-4 py-2.5 rounded-lg text-sm font-semibold
            bg-primary text-primary-foreground
            hover:bg-primary/90 active:scale-[0.97]
            transition-all disabled:opacity-50 disabled:cursor-not-allowed
          "
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Actualizando...
            </>
          ) : (
            <>
              {config.nextLabel}
              <ChevronRight className="h-4 w-4" />
            </>
          )}
        </button>
      )}

      {/* Estado final — sin acción */}
      {!config.nextLabel && order.status === "ready" && (
        <div className="w-full text-center text-xs font-semibold text-green-700 dark:text-green-400 bg-green-100 dark:bg-green-900/30 rounded-lg py-2">
          Esperando al repartidor
        </div>
      )}
    </div>
  );
}
