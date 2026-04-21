"use server";

import { revalidatePath } from "next/cache";
import { assertStaff } from "@/app/staff/actions";
import type { OrderStatus } from "@/lib/supabase/types";

// Staff solo puede avanzar pedidos hacia adelante — no cancelar, no delivery
const STAFF_FORWARD_TRANSITIONS: Partial<Record<OrderStatus, OrderStatus>> = {
  pending: "confirmed",
  confirmed: "preparing",
  preparing: "ready",
};

/**
 * Avanza el estado de un pedido al siguiente paso en cocina.
 * Seguridad en capas:
 *   1. assertStaff() verifica rol y kitchen_id del usuario
 *   2. RLS en Supabase filtra por kitchen_id automáticamente
 *   3. .eq("kitchen_id", kitchenId) en el UPDATE previene IDOR si RLS falla
 *   4. Transiciones válidas explícitas — staff no puede cancelar ni asignar delivery
 */
export async function advanceOrderStatus(orderId: string) {
  if (!orderId || typeof orderId !== "string") {
    throw new Error("ID de pedido inválido");
  }

  const { supabase, kitchenId } = await assertStaff();

  // Fetch order: RLS + filtro explícito kitchen_id como defensa en profundidad
  const { data: order, error: fetchError } = await supabase
    .from("orders")
    .select("id, status, kitchen_id")
    .eq("id", orderId)
    .eq("kitchen_id", kitchenId) // IDOR defense — no confiar solo en RLS
    .single();

  if (fetchError || !order) {
    throw new Error("Pedido no encontrado o no pertenece a tu cocina.");
  }

  const nextStatus = STAFF_FORWARD_TRANSITIONS[order.status as OrderStatus];
  if (!nextStatus) {
    throw new Error(
      `El pedido en estado "${order.status}" no puede avanzar desde este panel.`
    );
  }

  const { error } = await supabase
    .from("orders")
    .update({
      status: nextStatus,
      updated_at: new Date().toISOString(),
    })
    .eq("id", orderId)
    .eq("kitchen_id", kitchenId); // doble seguridad en UPDATE

  if (error) throw new Error(error.message);

  revalidatePath("/staff/orders");
}
