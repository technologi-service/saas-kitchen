import type { KitchenPlan } from "./supabase/types";

export interface PlanFeatures {
  maxProducts: number;   // -1 = unlimited
  maxCategories: number;
  maxStaff: number;      // -1 = unlimited (excluding admin)
  inventory: boolean;
  recipes: boolean;
  branding: boolean;
  delivery: boolean;
  kds: boolean;
}

export const PLAN_FEATURES: Record<KitchenPlan, PlanFeatures> = {
  free: {
    maxProducts: 10,
    maxCategories: 3,
    maxStaff: 0,
    inventory: false,
    recipes: false,
    branding: false,
    delivery: false,
    kds: true,
  },
  starter: {
    maxProducts: 30,
    maxCategories: 10,
    maxStaff: 3,
    inventory: true,
    recipes: false,
    branding: true,
    delivery: false,
    kds: true,
  },
  pro: {
    maxProducts: -1,
    maxCategories: -1,
    maxStaff: 10,
    inventory: true,
    recipes: true,
    branding: true,
    delivery: true,
    kds: true,
  },
  enterprise: {
    maxProducts: -1,
    maxCategories: -1,
    maxStaff: -1,
    inventory: true,
    recipes: true,
    branding: true,
    delivery: true,
    kds: true,
  },
};

export const PLAN_LABELS: Record<KitchenPlan, string> = {
  free: "Gratis",
  starter: "Starter",
  pro: "Pro",
  enterprise: "Enterprise",
};

export const PLAN_PRICES_MXN: Record<KitchenPlan, number | null> = {
  free: null,
  starter: 299,
  pro: 699,
  enterprise: null, // contactar ventas
};

export function getPlanFeatures(plan: KitchenPlan): PlanFeatures {
  return PLAN_FEATURES[plan];
}

export function canUpgrade(plan: KitchenPlan): boolean {
  return plan === "free" || plan === "starter";
}

export function isAtLimit(
  plan: KitchenPlan,
  resource: "products" | "categories" | "staff",
  current: number
): boolean {
  const features = PLAN_FEATURES[plan];
  const max =
    resource === "products"
      ? features.maxProducts
      : resource === "categories"
        ? features.maxCategories
        : features.maxStaff;
  return max !== -1 && current >= max;
}
