import { createClient } from "@/lib/supabase/server";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { SettingsForm } from "./_components/settings-form";
import { BrandingForm } from "./_components/branding-form";
import { SettingsTabs } from "./_components/settings-tabs";
import { CreditCard, Shield } from "lucide-react";
import type { KitchenPlan, KitchenStatus } from "@/lib/supabase/types";

const PLAN_LABELS: Record<KitchenPlan, string> = {
  starter: "Starter",
  pro: "Pro",
  enterprise: "Enterprise",
};

const STATUS_LABELS: Record<KitchenStatus, string> = {
  active: "Activa",
  inactive: "Inactiva",
  suspended: "Suspendida",
};

const STATUS_VARIANT: Record<KitchenStatus, "default" | "secondary" | "destructive"> = {
  active: "default",
  inactive: "secondary",
  suspended: "destructive",
};

export default async function SettingsPage() {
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

  const { data: kitchen } = await supabase
    .from("kitchens")
    .select("*")
    .eq("id", profile.kitchen_id)
    .single();

  if (!kitchen) return null;

  const generalContent = (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Datos de la cocina</CardTitle>
        </CardHeader>
        <CardContent>
          <SettingsForm kitchen={kitchen} />
        </CardContent>
      </Card>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Shield className="h-4 w-4 text-muted-foreground" />
              Plan y estado
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Plan actual</span>
              <Badge variant="outline">
                {PLAN_LABELS[kitchen.plan as KitchenPlan]}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Estado</span>
              <Badge variant={STATUS_VARIANT[kitchen.status as KitchenStatus]}>
                {STATUS_LABELS[kitchen.status as KitchenStatus]}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Slug</span>
              <span className="text-sm font-mono">{kitchen.slug}</span>
            </div>
            <Separator />
            <p className="text-xs text-muted-foreground">
              Para cambiar el plan contacta a soporte o al super administrador.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-muted-foreground" />
              Suscripción
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Stripe Customer
              </span>
              <span className="text-xs font-mono text-muted-foreground">
                {kitchen.stripe_customer_id
                  ? `${kitchen.stripe_customer_id.slice(0, 16)}…`
                  : "No configurado"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Suscripción
              </span>
              {kitchen.stripe_subscription_id ? (
                <Badge variant="default" className="text-xs">
                  Activa
                </Badge>
              ) : (
                <span className="text-xs text-muted-foreground">
                  Sin suscripción
                </span>
              )}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Registrada
              </span>
              <span className="text-xs text-muted-foreground">
                {new Date(kitchen.created_at).toLocaleDateString("es-MX", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const brandingContent = (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Identidad visual de la cocina</CardTitle>
      </CardHeader>
      <CardContent>
        <BrandingForm kitchen={kitchen} />
      </CardContent>
    </Card>
  );

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Configuración</h1>
      <SettingsTabs
        generalContent={generalContent}
        brandingContent={brandingContent}
      />
    </div>
  );
}
