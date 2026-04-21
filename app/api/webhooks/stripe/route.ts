import { headers } from "next/headers";
import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/server";
import type { KitchenPlan } from "@/lib/supabase/types";

function strId(v: unknown): string | null {
  if (!v) return null;
  if (typeof v === "string") return v;
  if (typeof v === "object" && v !== null && "id" in v) return (v as { id: string }).id;
  return null;
}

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
    // Self-service upgrade via Checkout
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const kitchenId = session.client_reference_id;
      const plan = session.metadata?.plan as KitchenPlan | undefined;
      const subscriptionId = strId(session.subscription);
      const customerId = strId(session.customer);

      if (kitchenId && plan) {
        await supabase
          .from("kitchens")
          .update({
            plan,
            status: "active",
            ...(customerId && { stripe_customer_id: customerId }),
            ...(subscriptionId && { stripe_subscription_id: subscriptionId }),
          })
          .eq("id", kitchenId);
      }
      break;
    }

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

      // Degradar a free cuando cancela
      await supabase
        .from("kitchens")
        .update({ status: "inactive", plan: "free", stripe_subscription_id: null })
        .eq("stripe_subscription_id", subscription.id);

      break;
    }

    case "invoice.payment_succeeded": {
      const invoice = event.data.object as Stripe.Invoice;
      const subscriptionId =
        invoice.parent?.type === "subscription_details"
          ? invoice.parent.subscription_details?.subscription
          : null;
      if (subscriptionId) {
        const subId = strId(subscriptionId);
        if (subId) {
          await supabase
            .from("kitchens")
            .update({ status: "active" })
            .eq("stripe_subscription_id", subId);
        }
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
        const subId = strId(subscriptionId);
        if (subId) {
          await supabase
            .from("kitchens")
            .update({ status: "suspended" })
            .eq("stripe_subscription_id", subId);
        }
      }
      break;
    }

    default:
      break;
  }

  return NextResponse.json({ received: true });
}
