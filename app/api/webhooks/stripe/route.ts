import { headers } from "next/headers";
import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const body = await request.text();
  const headersList = await headers();
  const signature = headersList.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Missing stripe-signature" }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `Webhook signature verification failed: ${message}` },
      { status: 400 }
    );
  }

  const supabase = createAdminClient();

  switch (event.type) {
    case "customer.subscription.updated": {
      const subscription = event.data.object as Stripe.Subscription;
      const status = subscription.status === "active" ? "active" : "suspended";

      await supabase
        .from("kitchens")
        .update({ status, stripe_subscription_id: subscription.id })
        .eq("stripe_subscription_id", subscription.id);

      break;
    }

    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;

      await supabase
        .from("kitchens")
        .update({ status: "inactive" })
        .eq("stripe_subscription_id", subscription.id);

      break;
    }

    case "invoice.payment_succeeded": {
      const invoice = event.data.object as Stripe.Invoice;
      // En Stripe API 2025, subscription esta en parent.subscription_details.subscription
      const subscriptionId =
        invoice.parent?.type === "subscription_details"
          ? invoice.parent.subscription_details?.subscription
          : null;
      if (subscriptionId) {
        const subId =
          typeof subscriptionId === "string"
            ? subscriptionId
            : subscriptionId.id;
        await supabase
          .from("kitchens")
          .update({ status: "active" })
          .eq("stripe_subscription_id", subId);
      }
      break;
    }

    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      const subscriptionId =
        invoice.parent?.type === "subscription_details"
          ? invoice.parent.subscription_details?.subscription
          : null;
      if (subscriptionId) {
        const subId =
          typeof subscriptionId === "string"
            ? subscriptionId
            : subscriptionId.id;
        await supabase
          .from("kitchens")
          .update({ status: "suspended" })
          .eq("stripe_subscription_id", subId);
      }
      break;
    }

    default:
      // Evento no manejado — ignorar
      break;
  }

  return NextResponse.json({ received: true });
}
