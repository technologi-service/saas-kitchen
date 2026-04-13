"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { OrderRow } from "./order-row";
import { OrderDetailDialog } from "./order-detail-dialog";
import type { OrderStatus } from "@/lib/supabase/types";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface OrdersClientProps {
  orders: any[];
  deliveryPeople: { id: string; full_name: string | null; phone: string | null }[];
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

export function OrdersClient({ orders, deliveryPeople }: OrdersClientProps) {
  const [activeTab, setActiveTab] = useState<OrderStatus | "all">("all");
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);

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
        <div className="text-center py-16 text-muted-foreground border border-dashed rounded-lg">
          <p className="text-sm">No hay pedidos en este filtro.</p>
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
