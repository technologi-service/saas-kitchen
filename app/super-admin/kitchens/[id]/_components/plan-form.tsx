"use client";

import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { assignPlan } from "../../actions";
import type { AssignPlanState, } from "../../actions";
import type { KitchenPlan } from "@/lib/supabase/types";

const initialState: AssignPlanState = {};

export function PlanForm({
  kitchenId,
  currentPlan,
}: {
  kitchenId: string;
  currentPlan: KitchenPlan;
}) {
  const boundAction = assignPlan.bind(null, kitchenId);
  const [state, formAction, isPending] = useActionState(
    boundAction,
    initialState
  );

  useEffect(() => {
    if (state.success) toast.success("Plan asignado y suscripción creada en Stripe.");
    if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="plan">Nuevo plan</Label>
        <Select name="plan" defaultValue={currentPlan}>
          <SelectTrigger id="plan">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="free">Gratis</SelectItem>
            <SelectItem value="starter">Starter</SelectItem>
            <SelectItem value="pro">Pro</SelectItem>
            <SelectItem value="enterprise">Enterprise</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="admin_email">Email (para Stripe)</Label>
        <Input
          id="admin_email"
          name="admin_email"
          type="email"
          placeholder="admin@cocina.com"
        />
        <p className="text-xs text-muted-foreground">
          Requerido si la cocina no tiene cliente Stripe aún.
        </p>
      </div>

      <Button type="submit" variant="outline" disabled={isPending}>
        {isPending ? "Procesando..." : "Asignar plan y crear suscripción"}
      </Button>
    </form>
  );
}
