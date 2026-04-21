import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { OrdersBoard } from "./_components/orders-board";
import type { OrderWithRelations } from "@/lib/supabase/types";

export const dynamic = "force-dynamic";

export default async function StaffOrdersPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/auth/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, kitchen_id")
    .eq("id", user.id)
    .single();

  if (
    !profile?.kitchen_id ||
    !["staff", "admin"].includes(profile.role)
  ) {
    redirect("/auth/login");
  }

  const kitchenId = profile.kitchen_id;

  // Solo pedidos activos — excluir delivered y cancelled (no relevantes en cocina)
  const { data: orders } = await supabase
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
    .in("status", ["pending", "confirmed", "preparing", "ready"])
    .order("created_at", { ascending: true })
    .returns<OrderWithRelations[]>();

  return (
    <OrdersBoard initialOrders={orders ?? []} kitchenId={kitchenId} />
  );
}
