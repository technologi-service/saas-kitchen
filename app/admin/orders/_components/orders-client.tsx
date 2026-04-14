"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { createClient } from "@/lib/supabase/client";
import { OrderRow } from "./order-row";
import { OrderDetailDialog } from "./order-detail-dialog";
import type { OrderStatus } from "@/lib/supabase/types";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface OrdersClientProps {
  orders: any[];
  deliveryPeople: { id: string; full_name: string | null; phone: string | null }[];
  kitchenId: string;
}

const STATUS_TABS: { value: OrderStatus | "all"; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "pending", label: "Pendientes" },
  { value: "confirmed", label: "Confirmados" },
  { value: "preparing", label: "Preparando" },
  { value: "ready", label: "Listos" },
  { value: "picked_up", label: "Recogidos" },
  { value: "delivered", label: "Entregados" },
  { value: "cancelled", label: "Cancelados" },
];

export function OrdersClient({ orders, deliveryPeople, kitchenId }: OrdersClientProps) {
  const router = useRouter();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [activeTab, setActiveTab] = useState<OrderStatus | "all">("all");
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);

  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`orders:kitchen:${kitchenId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
          filter: `kitchen_id=eq.${kitchenId}`,
        },
        () => {
          if (debounceRef.current) clearTimeout(debounceRef.current);
          debounceRef.current = setTimeout(() => router.refresh(), 1500);
        }
      )
      .subscribe();

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      supabase.removeChannel(channel);
    };
  }, [kitchenId, router]);

  const filteredOrders =
    activeTab === "all"
      ? orders
      : orders.filter((o) => o.status === activeTab);

  // Contar por status
  const countByStatus = (status: OrderStatus) =>
    orders.filter((o) => o.status === status).length;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Pedidos</h1>

      {/* Tabs de filtro */}
      <div className="flex flex-wrap gap-1.5 mb-6">
        {STATUS_TABS.map(({ value, label }) => {
          const count = value === "all" ? orders.length : countByStatus(value);
          const isActive = activeTab === value;
          return (
            <button
              key={value}
              onClick={() => setActiveTab(value)}
              className={`
                px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
                ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }
              `}
            >
              {label}
              {count > 0 && (
                <Badge
                  variant="secondary"
                  className="ml-1.5 text-[10px] px-1.5"
                >
                  {count}
                </Badge>
              )}
            </button>
          );
        })}
      </div>

      {/* Tabla de pedidos */}
      {filteredOrders.length === 0 ? (
        <div className="text-center py-16 border border-dashed rounded-lg">
          <ShoppingBag className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
          {orders.length === 0 ? (
            <>
              <p className="text-sm font-medium mb-1">Sin pedidos aún</p>
              <p className="text-xs text-muted-foreground">
                Los nuevos pedidos aparecerán aquí en tiempo real.
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              No hay pedidos con este estado.
            </p>
          )}
        </div>
      ) : (
        <div className="border rounded-lg shadow-sm overflow-x-auto">
          <Table className="min-w-[800px]">
            <TableHeader>
              <TableRow>
                <TableHead>Pedido</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Delivery</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredOrders.map((order) => (
                <OrderRow
                  key={order.id}
                  order={order}
                  deliveryPeople={deliveryPeople}
                  onViewDetail={() => setSelectedOrder(order)}
                />
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Dialog de detalle */}
      <OrderDetailDialog
        order={selectedOrder}
        deliveryPeople={deliveryPeople}
        onOpenChange={(open) => {
          if (!open) setSelectedOrder(null);
        }}
      />
    </div>
  );
}
