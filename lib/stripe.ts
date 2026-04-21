import Stripe from "stripe";

// Singleton lazy para evitar inicializacion en build sin env vars
let _stripe: Stripe | undefined;

export function getStripe(): Stripe {
  if (!_stripe) {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error("STRIPE_SECRET_KEY is not set");
    }
    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2026-03-25.dahlia",
      typescript: true,
    });
  }
  return _stripe;
}

// Alias para compatibilidad
export const stripe = new Proxy({} as Stripe, {
  get(_, prop) {
    return getStripe()[prop as keyof Stripe];
  },
});

/**
 * Crea un Customer en Stripe para una cocina nueva.
 * Llamar desde la Server Action de creacion de cocinas (super_admin).
 */
export async function createStripeCustomer(params: {
  kitchenName: string;
  email: string;
}) {
  return stripe.customers.create({
    name: params.kitchenName,
    email: params.email,
    metadata: {
      source: "saas-kitchen",
    },
  });
}

/**
 * Crea una Subscription en Stripe para una cocina.
 * El plan se mapea a un Price ID configurado en variables de entorno.
 */
export async function createStripeSubscription(params: {
  customerId: string;
  priceId: string;
}) {
  return stripe.subscriptions.create({
    customer: params.customerId,
    items: [{ price: params.priceId }],
    payment_behavior: "default_incomplete",
    payment_settings: { save_default_payment_method: "on_subscription" },
    expand: ["latest_invoice.payment_intent"],
  });
}

/**
 * Cancela la subscription de una cocina.
 */
export async function cancelStripeSubscription(subscriptionId: string) {
  return stripe.subscriptions.cancel(subscriptionId);
}

/** Mapa de planes a Price IDs (configurar en .env) */
export const PLAN_PRICE_IDS: Record<string, string> = {
  starter: process.env.STRIPE_PRICE_ID_STARTER ?? "",
  pro: process.env.STRIPE_PRICE_ID_PRO ?? "",
  enterprise: process.env.STRIPE_PRICE_ID_ENTERPRISE ?? "",
};

/**
 * Crea una sesión de Stripe Checkout para self-service upgrade.
 * kitchenId se usa como client_reference_id para identificar la cocina en el webhook.
 */
export async function createCheckoutSession(params: {
  kitchenId: string;
  customerId: string;
  priceId: string;
  plan: string;
  successUrl: string;
  cancelUrl: string;
}) {
  return stripe.checkout.sessions.create({
    customer: params.customerId,
    mode: "subscription",
    line_items: [{ price: params.priceId, quantity: 1 }],
    client_reference_id: params.kitchenId,
    metadata: { plan: params.plan },
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
  });
}

/**
 * Crea o recupera un Stripe Customer para una cocina.
 * Devuelve el customer id.
 */
export async function getOrCreateStripeCustomer(params: {
  kitchenId: string;
  kitchenName: string;
  email: string;
  existingCustomerId: string | null;
}): Promise<string> {
  if (params.existingCustomerId) return params.existingCustomerId;
  const customer = await createStripeCustomer({
    kitchenName: params.kitchenName,
    email: params.email,
  });
  return customer.id;
}
