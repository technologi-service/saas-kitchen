"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { OrderCard } from "./order-card";
import { ShoppingBag, Wifi, WifiOff, Bell } from "lucide-react";
import type { OrderWithRelations, OrderStatus } from "@/lib/supabase/types";

const COLUMNS: {
  status: OrderStatus;
  label: string;
  topColor: string;
  emptyMsg: string;
}[] = [
  {
    status: "pending",
    label: "Nuevos",
    topColor: "border-t-yellow-400",
    emptyMsg: "Sin pedidos nuevos",
  },
  {
    status: "confirmed",
    label: "Confirmados",
    topColor: "border-t-blue-400",
    emptyMsg: "Sin pedidos confirmados",
  },
  {
    status: "preparing",
    label: "En preparación",
    topColor: "border-t-orange-400",
    emptyMsg: "Sin pedidos en cocina",
  },
  {
    status: "ready",
    label: "Listos",
    topColor: "border-t-green-400",
    emptyMsg: "Sin pedidos listos",
  },
];

interface OrdersBoardProps {
  initialOrders: OrderWithRelations[];
  kitchenId: string;
}

export function OrdersBoard({ initialOrders, kitchenId }: OrdersBoardProps) {
  const router = useRouter();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [connected, setConnected] = useState(false);
  const [newOrderIds, setNewOrderIds] = useState<Set<string>>(new Set());
  const knownIdsRef = useRef<Set<string>>(
    new Set(initialOrders.map((o) => o.id))
  );

  // Notificación sonora via Web Audio API (sin dependencias externas)
  const playAlert = useCallback(() => {
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.setValueAtTime(1100, ctx.currentTime + 0.12);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.24);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.5);
    } catch {
      // silencioso si el browser bloquea audio
    }
  }, []);

  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`staff:orders:${kitchenId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
          filter: `kitchen_id=eq.${kitchenId}`,
        },
        (payload) => {
          // Nuevo pedido pendiente → alerta visual + sonido
          if (
            payload.eventType === "INSERT" &&
            (payload.new as { status: string })?.status === "pending"
          ) {
            const newId = (payload.new as { id: string }).id;
            if (!knownIdsRef.current.has(newId)) {
              playAlert();
              setNewOrderIds((prev) => new Set(prev).add(newId));
              // Quitar highlight después de 4s
              setTimeout(() => {
                setNewOrderIds((prev) => {
                  const next = new Set(prev);
                  next.delete(newId);
                  return next;
                });
              }, 4000);
            }
          }

          // Debounce refresh para no saturar con cambios rápidos
          if (debounceRef.current) clearTimeout(debounceRef.current);
          debounceRef.current = setTimeout(() => router.refresh(), 800);
        }
      )
      .subscribe((status) => {
        setConnected(status === "SUBSCRIBED");
      });

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      supabase.removeChannel(channel);
    };
  }, [kitchenId, router, playAlert]);

  // Mantener referencia de IDs conocidos sincronizada
  useEffect(() => {
    knownIdsRef.current = new Set(initialOrders.map((o) => o.id));
  }, [initialOrders]);

  const pendingCount = initialOrders.filter((o) => o.status === "pending").length;
  const totalActive = initialOrders.length;

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-background">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-border bg-card shrink-0 gap-4">
        <div className="flex items-center gap-3">
          <ShoppingBag className="h-5 w-5 text-primary shrink-0" />
          <h1 className="font-bold text-base md:text-lg">Panel de Cocina</h1>
          {totalActive > 0 && (
            <span className="bg-primary text-primary-foreground text-xs font-bold px-2 py-0.5 rounded-full">
              {totalActive} activos
            </span>
          )}
          {pendingCount > 0 && (
            <span className="flex items-center gap-1 bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-0.5 rounded-full animate-pulse">
              <Bell className="h-3 w-3" />
              {pendingCount} nuevo{pendingCount !== 1 ? "s" : ""}
            </span>
          )}
        </div>

        {/* Indicador de conexión realtime */}
        <div
          className={`flex items-center gap-1.5 text-xs font-medium shrink-0 ${
            connected ? "text-green-600" : "text-red-500"
          }`}
        >
          {connected ? (
            <Wifi className="h-3.5 w-3.5" />
          ) : (
            <WifiOff className="h-3.5 w-3.5" />
          )}
          <span className="hidden sm:inline">
            {connected ? "En vivo" : "Reconectando..."}
          </span>
        </div>
      </header>

      {/* Tablero Kanban */}
      <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-2 p-2 md:p-3 overflow-hidden">
        {COLUMNS.map(({ status, label, topColor, emptyMsg }) => {
          const columnOrders = initialOrders
            .filter((o) => o.status === status)
            .sort(
              (a, b) =>
                new Date(a.created_at).getTime() -
                new Date(b.created_at).getTime()
            );

          return (
            <div
              key={status}
              className={`
                flex flex-col bg-muted/30 rounded-xl border-t-4 overflow-hidden
                ${topColor}
              `}
            >
              {/* Encabezado de columna */}
              <div className="flex items-center justify-between px-3 py-2.5 shrink-0">
                <span className="text-xs md:text-sm font-semibold">{label}</span>
                {columnOrders.length > 0 && (
                  <span
                    className={`
                      text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[1.25rem] text-center
                      ${
                        status === "pending"
                          ? "bg-yellow-400 text-yellow-900"
                          : "bg-foreground/10 text-foreground"
                      }
                    `}
                  >
                    {columnOrders.length}
                  </span>
                )}
              </div>

              {/* Cards con scroll */}
              <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-2">
                {columnOrders.length === 0 ? (
                  <div className="flex items-center justify-center h-16">
                    <p className="text-xs text-muted-foreground/50">{emptyMsg}</p>
                  </div>
                ) : (
                  columnOrders.map((order) => (
                    <OrderCard
                      key={order.id}
                      order={order}
                      highlight={newOrderIds.has(order.id)}
                    />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
