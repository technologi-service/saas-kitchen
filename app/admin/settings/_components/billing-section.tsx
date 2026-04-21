"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { CheckCircle2, Circle, Zap, Building2, Rocket } from "lucide-react";
import { startUpgrade } from "@/app/admin/billing/actions";
import { PLAN_FEATURES, PLAN_LABELS, PLAN_PRICES_MXN } from "@/lib/plans";
import type { KitchenPlan } from "@/lib/supabase/types";

interface BillingSectionProps {
  currentPlan: KitchenPlan;
  kitchenName: string;
  stripeSubscriptionId: string | null;
}

const UPGRADE_PLANS: KitchenPlan[] = ["starter", "pro"];

const PLAN_ICONS: Record<string, React.ReactNode> = {
  free: <Circle className="h-4 w-4" />,
  starter: <Zap className="h-4 w-4 text-yellow-500" />,
  pro: <Rocket className="h-4 w-4 text-blue-500" />,
  enterprise: <Building2 className="h-4 w-4 text-purple-500" />,
};

function FeatureRow({ label, enabled }: { label: string; enabled: boolean }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      {enabled ? (
        <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
      ) : (
        <Circle className="h-4 w-4 text-muted-foreground shrink-0" />
      )}
      <span className={enabled ? "text-foreground" : "text-muted-foreground line-through"}>
        {label}
      </span>
    </div>
  );
}

function PlanCard({
  plan,
  current,
  onUpgrade,
  loading,
}: {
  plan: KitchenPlan;
  current: boolean;
  onUpgrade: () => void;
  loading: boolean;
}) {
  const features = PLAN_FEATURES[plan];
  const price = PLAN_PRICES_MXN[plan];

  return (
    <div
      className={`rounded-xl border p-4 space-y-3 transition-colors ${
        current ? "border-primary bg-primary/5" : "border-border"
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 font-semibold">
          {PLAN_ICONS[plan]}
          {PLAN_LABELS[plan]}
        </div>
        {current && (
          <Badge variant="default" className="text-xs">
            Plan actual
          </Badge>
        )}
      </div>

      {price !== null ? (
        <p className="text-2xl font-bold">
          ${price}
          <span className="text-sm font-normal text-muted-foreground">/mes MXN</span>
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">Contacta a ventas</p>
      )}

      <Separator />

      <div className="space-y-1.5">
        <FeatureRow
          label={
            features.maxProducts === -1
              ? "Productos ilimitados"
              : `Hasta ${features.maxProducts} productos`
          }
          enabled
        />
        <FeatureRow
          label={
            features.maxStaff === -1
              ? "Staff ilimitado"
              : features.maxStaff === 0
                ? "Sin invitaciones de staff"
                : `Hasta ${features.maxStaff} miembros de staff`
          }
          enabled={features.maxStaff !== 0}
        />
        <FeatureRow label="Inventario" enabled={features.inventory} />
        <FeatureRow label="Recetas" enabled={features.recipes} />
        <FeatureRow label="Branding personalizado" enabled={features.branding} />
        <FeatureRow label="Módulo delivery" enabled={features.delivery} />
      </div>

      {!current && price !== null && (
        <Button
          className="w-full"
          size="sm"
          onClick={onUpgrade}
          disabled={loading}
        >
          {loading ? "Redirigiendo..." : `Upgrade a ${PLAN_LABELS[plan]}`}
        </Button>
      )}

      {!current && price === null && (
        <Button className="w-full" size="sm" variant="outline" disabled>
          Contactar ventas
        </Button>
      )}
    </div>
  );
}

export function BillingSection({
  currentPlan,
  kitchenName,
  stripeSubscriptionId,
}: BillingSectionProps) {
  const [isPending, startTransition] = useTransition();

  function handleUpgrade(plan: KitchenPlan) {
    startTransition(async () => {
      await startUpgrade(plan);
    });
  }

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-border p-4 space-y-1">
        <p className="text-sm font-medium">{kitchenName}</p>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Plan actual:</span>
          <Badge variant={currentPlan === "free" ? "secondary" : "default"}>
            {PLAN_LABELS[currentPlan]}
          </Badge>
          {stripeSubscriptionId && (
            <Badge variant="outline" className="text-xs">
              Suscripción activa
            </Badge>
          )}
        </div>
      </div>

      {currentPlan === "free" && (
        <p className="text-sm text-muted-foreground">
          Estás en el plan gratuito. Elige un plan para desbloquear más
          funcionalidades.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {(["free", ...UPGRADE_PLANS] as KitchenPlan[]).map((plan) => (
          <PlanCard
            key={plan}
            plan={plan}
            current={currentPlan === plan}
            onUpgrade={() => handleUpgrade(plan)}
            loading={isPending}
          />
        ))}
      </div>

      {currentPlan !== "free" && stripeSubscriptionId && (
        <p className="text-xs text-muted-foreground">
          Para cancelar o cambiar tu suscripción contacta al soporte o al super
          administrador.
        </p>
      )}
    </div>
  );
}
