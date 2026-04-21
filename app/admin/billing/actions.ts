"use server";

import { redirect } from "next/navigation";
import { assertAdmin } from "@/app/admin/actions";
import { createAdminClient } from "@/lib/supabase/server";
import {
  createCheckoutSession,
  getOrCreateStripeCustomer,
  PLAN_PRICE_IDS,
} from "@/lib/stripe";
import type { KitchenPlan } from "@/lib/supabase/types";

export async function startUpgrade(plan: KitchenPlan) {
  const { kitchenId, supabase } = await assertAdmin();

  const priceId = PLAN_PRICE_IDS[plan];
  if (!priceId) {
    throw new Error(`Plan "${plan}" no tiene Price ID configurado.`);
  }

  const { data: kitchen } = await supabase
    .from("kitchens")
    .select("name, stripe_customer_id")
    .eq("id", kitchenId)
    .single();

  if (!kitchen) throw new Error("Cocina no encontrada.");

  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email) throw new Error("No se pudo obtener el email del usuario.");

  const adminClient = createAdminClient();
  const customerId = await getOrCreateStripeCustomer({
    kitchenId,
    kitchenName: kitchen.name,
    email: user.email,
    existingCustomerId: kitchen.stripe_customer_id,
  });

  // Guardar customer id si fue recién creado
  if (!kitchen.stripe_customer_id) {
    await adminClient
      .from("kitchens")
      .update({ stripe_customer_id: customerId })
      .eq("id", kitchenId);
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
  const session = await createCheckoutSession({
    kitchenId,
    customerId,
    priceId,
    plan,
    successUrl: `${appUrl}/admin/billing/success?session_id={CHECKOUT_SESSION_ID}`,
    cancelUrl: `${appUrl}/admin/settings`,
  });

  if (!session.url) throw new Error("No se pudo crear la sesión de pago.");

  redirect(session.url);
}
