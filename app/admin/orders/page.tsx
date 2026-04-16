import { createClient } from "@/lib/supabase/server";
import { OrdersClient } from "./_components/orders-client";
import type { OrderWithRelations } from "@/lib/supabase/types";

export default async function OrdersPage() {
  const supabase = await createClient();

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

  // Fetch paralelo: pedidos con customer + items, y repartidores disponibles
  const [{ data: orders }, { data: deliveryPeople }] = await Promise.all([
    supabase
      .from("orders")
      .select(
        `
        *,
        customer:profiles!orders_customer_id_fkey(full_name, phone),
        delivery_person:profiles!orders_delivery_person_id_fkey(full_name, phone),
        order_items(
          id,
          quantity,
          unit_price,
          notes,
          product:products(name)
        )
      `
      )
      .eq("kitchen_id", kitchenId)
      .order("created_at", { ascending: false })
      .limit(100)
      .returns<OrderWithRelations[]>(),
    supabase
      .from("profiles")
      .select("id, full_name, phone")
      .eq("kitchen_id", kitchenId)
      .eq("role", "delivery"),
  ]);

  return (
    <OrdersClient
      orders={orders ?? []}
      deliveryPeople={deliveryPeople ?? []}
      kitchenId={kitchenId}
    />
  );
}
