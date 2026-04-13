"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/app/admin/actions";
import type { OrderStatus } from "@/lib/supabase/types";

// Transiciones de estado válidas
const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["picked_up", "cancelled"],
  picked_up: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

export type OrderActionState = {
  error?: string;
  success?: boolean;
};

/**
 * Actualiza el estado de un pedido con validación de transiciones.
 */
export async function updateOrderStatus(
  orderId: string,
  newStatus: OrderStatus
) {
  const { supabase } = await assertAdmin();

  // Obtener estado actual
  const { data: order, error: fetchError } = await supabase
    .from("orders")
    .select("status")
    .eq("id", orderId)
    .single();

  if (fetchError || !order) throw new Error("Pedido no encontrado.");

  const currentStatus = order.status as OrderStatus;
  const allowed = VALID_TRANSITIONS[currentStatus];

  if (!allowed.includes(newStatus)) {
    throw new Error(
      `Transición no permitida: ${currentStatus} → ${newStatus}`
    );
  }

  const { error } = await supabase
    .from("orders")
    .update({ status: newStatus })
    .eq("id", orderId);

  if (error) throw new Error(error.message);

  revalidatePath("/admin/orders");
}

/**
 * Asigna un repartidor a un pedido.
 * El delivery luego debe aceptarlo desde su módulo (Fase D).
 */
export async function assignDelivery(
  orderId: string,
  deliveryPersonId: string
) {
  const { supabase } = await assertAdmin();

  // Verificar que el repartidor pertenece a la misma cocina
  const { data: deliveryProfile } = await supabase
    .from("profiles")
    .select("role, kitchen_id")
    .eq("id", deliveryPersonId)
    .single();

  if (!deliveryProfile || deliveryProfile.role !== "delivery") {
    throw new Error("El usuario seleccionado no es un repartidor.");
  }

  const { error } = await supabase
    .from("orders")
    .update({ delivery_person_id: deliveryPersonId })
    .eq("id", orderId);

  if (error) throw new Error(error.message);

  revalidatePath("/admin/orders");
}

/**
 * Desasigna el repartidor de un pedido.
 */
export async function unassignDelivery(orderId: string) {
  const { supabase } = await assertAdmin();

  const { error } = await supabase
    .from("orders")
    .update({ delivery_person_id: null })
    .eq("id", orderId);

  if (error) throw new Error(error.message);

  revalidatePath("/admin/orders");
}
