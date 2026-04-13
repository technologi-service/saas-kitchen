"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import {
  createStripeCustomer,
  createStripeSubscription,
  cancelStripeSubscription,
  PLAN_PRICE_IDS,
} from "@/lib/stripe";
import type { KitchenPlan, KitchenStatus } from "@/lib/supabase/types";

// ─── Utilidades ────────────────────────────────────────────────────────────────

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

async function assertSuperAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("No autenticado");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "super_admin") {
    throw new Error("No autorizado");
  }

  return { userId: user.id };
}

// ─── Action: Crear Kitchen ──────────────────────────────────────────────────────

export type CreateKitchenState = {
  error?: string;
  success?: boolean;
};

export async function createKitchen(
  _prev: CreateKitchenState,
  formData: FormData
): Promise<CreateKitchenState> {
  const { userId } = await assertSuperAdmin();

  const name = (formData.get("name") as string)?.trim();
  const address = (formData.get("address") as string)?.trim() || null;
  const phone = (formData.get("phone") as string)?.trim() || null;
  const plan = (formData.get("plan") as KitchenPlan) || "starter";
  const adminEmail = (formData.get("admin_email") as string)?.trim() || null;

  if (!name) return { error: "El nombre es requerido." };

  const slug = slugify(name);
  if (!slug) return { error: "El nombre no genera un slug válido." };

  const adminClient = createAdminClient();

  // Verificar slug único
  const { data: existing } = await adminClient
    .from("kitchens")
    .select("id")
    .eq("slug", slug)
    .single();

  if (existing) {
    return { error: `Ya existe una cocina con el slug "${slug}". Usa otro nombre.` };
  }

  // Crear Stripe customer si hay email
  let stripeCustomerId: string | null = null;
  if (adminEmail) {
    try {
      const customer = await createStripeCustomer({
        kitchenName: name,
        email: adminEmail,
      });
      stripeCustomerId = customer.id;
    } catch {
      return { error: "Error al crear cliente en Stripe. Verifica las credenciales." };
    }
  }

  // Crear subscription si hay customer y plan no es el por defecto sin pago
  let stripeSubscriptionId: string | null = null;
  if (stripeCustomerId && PLAN_PRICE_IDS[plan]) {
    try {
      const subscription = await createStripeSubscription({
        customerId: stripeCustomerId,
        priceId: PLAN_PRICE_IDS[plan],
      });
      stripeSubscriptionId = subscription.id;
    } catch {
      // No bloquear la creación de la cocina si falla Stripe
      console.error("Warning: No se pudo crear subscription en Stripe");
    }
  }

  const { data: newKitchen, error: insertError } = await adminClient.from("kitchens").insert({
    name,
    slug,
    address,
    phone,
    plan,
    status: stripeSubscriptionId ? "active" : "inactive",
    stripe_customer_id: stripeCustomerId,
    stripe_subscription_id: stripeSubscriptionId,
  }).select("id").single();

  if (insertError || !newKitchen) {
    return { error: `Error al crear la cocina: ${insertError?.message}` };
  }

  // Enviar invitación si hay email de administrador
  if (adminEmail) {
    const { data: invitation, error: invError } = await adminClient
      .from("pending_invitations")
      .insert({
        kitchen_id: newKitchen.id,
        role: "admin",
        email: adminEmail,
        invited_by: userId,
      })
      .select("token")
      .single();

    if (invitation && !invError) {
      const redirectTo = `${process.env.NEXT_PUBLIC_APP_URL}/auth/invite/${invitation.token}`;
      await adminClient.auth.admin.inviteUserByEmail(adminEmail, { redirectTo });
    }
  }

  revalidatePath("/super-admin/kitchens");
  return { success: true };
}

// ─── Action: Actualizar Kitchen ─────────────────────────────────────────────────

export type UpdateKitchenState = {
  error?: string;
  success?: boolean;
};

export async function updateKitchen(
  id: string,
  _prev: UpdateKitchenState,
  formData: FormData
): Promise<UpdateKitchenState> {
  await assertSuperAdmin();

  const name = (formData.get("name") as string)?.trim();
  const address = (formData.get("address") as string)?.trim() || null;
  const phone = (formData.get("phone") as string)?.trim() || null;

  if (!name) return { error: "El nombre es requerido." };

  const adminClient = createAdminClient();

  const { error } = await adminClient
    .from("kitchens")
    .update({ name, address, phone })
    .eq("id", id);

  if (error) return { error: `Error al actualizar: ${error.message}` };

  revalidatePath("/super-admin/kitchens");
  revalidatePath(`/super-admin/kitchens/${id}`);
  return { success: true };
}

// ─── Action: Cambiar Status ─────────────────────────────────────────────────────

export async function updateKitchenStatus(id: string, status: KitchenStatus) {
  await assertSuperAdmin();

  const adminClient = createAdminClient();
  const { error } = await adminClient
    .from("kitchens")
    .update({ status })
    .eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/super-admin/kitchens");
  revalidatePath(`/super-admin/kitchens/${id}`);
}

// ─── Action: Asignar Plan ───────────────────────────────────────────────────────

export type AssignPlanState = {
  error?: string;
  success?: boolean;
};

export async function assignPlan(
  kitchenId: string,
  _prev: AssignPlanState,
  formData: FormData
): Promise<AssignPlanState> {
  await assertSuperAdmin();

  const plan = formData.get("plan") as KitchenPlan;
  const adminEmail = (formData.get("admin_email") as string)?.trim();

  if (!plan) return { error: "Selecciona un plan." };

  const priceId = PLAN_PRICE_IDS[plan];
  if (!priceId) {
    return { error: `El plan "${plan}" no tiene Price ID configurado en el entorno.` };
  }

  const adminClient = createAdminClient();

  // Obtener kitchen actual
  const { data: kitchen, error: fetchError } = await adminClient
    .from("kitchens")
    .select("stripe_customer_id, stripe_subscription_id")
    .eq("id", kitchenId)
    .single();

  if (fetchError || !kitchen) return { error: "Cocina no encontrada." };

  let customerId = kitchen.stripe_customer_id;

  // Crear Stripe customer si no existe
  if (!customerId) {
    if (!adminEmail) {
      return { error: "Se requiere email para crear el cliente en Stripe." };
    }
    try {
      const { data: kitchenData } = await adminClient
        .from("kitchens")
        .select("name")
        .eq("id", kitchenId)
        .single();
      const customer = await createStripeCustomer({
        kitchenName: kitchenData?.name ?? "Cocina",
        email: adminEmail,
      });
      customerId = customer.id;
      await adminClient
        .from("kitchens")
        .update({ stripe_customer_id: customerId })
        .eq("id", kitchenId);
    } catch {
      return { error: "Error al crear cliente en Stripe." };
    }
  }

  // Cancelar subscription anterior si existe
  if (kitchen.stripe_subscription_id) {
    try {
      await cancelStripeSubscription(kitchen.stripe_subscription_id);
    } catch {
      console.error("Warning: No se pudo cancelar subscription anterior");
    }
  }

  // Crear nueva subscription
  try {
    const subscription = await createStripeSubscription({
      customerId,
      priceId,
    });

    await adminClient.from("kitchens").update({
      plan,
      stripe_subscription_id: subscription.id,
      status: "active",
    }).eq("id", kitchenId);
  } catch {
    return { error: "Error al crear la subscription en Stripe." };
  }

  revalidatePath("/super-admin/kitchens");
  revalidatePath(`/super-admin/kitchens/${kitchenId}`);
  return { success: true };
}

// ─── Action: Eliminar Kitchen ───────────────────────────────────────────────────

export async function deleteKitchen(id: string) {
  await assertSuperAdmin();

  const adminClient = createAdminClient();

  // Obtener subscription para cancelar en Stripe
  const { data: kitchen } = await adminClient
    .from("kitchens")
    .select("stripe_subscription_id")
    .eq("id", id)
    .single();

  if (kitchen?.stripe_subscription_id) {
    try {
      await cancelStripeSubscription(kitchen.stripe_subscription_id);
    } catch {
      console.error("Warning: No se pudo cancelar subscription al eliminar");
    }
  }

  const { error } = await adminClient.from("kitchens").delete().eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/super-admin/kitchens");
  redirect("/super-admin/kitchens");
}
