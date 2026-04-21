"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { UtensilsCrossed } from "lucide-react";
import { createMyKitchen, type CreateMyKitchenState } from "../actions";

const initialState: CreateMyKitchenState = {};

export function KitchenSetupForm() {
  const [state, formAction, isPending] = useActionState(createMyKitchen, initialState);

  useEffect(() => {
    if (state.success) {
      toast.success("¡Cocina creada! Recargando...");
      setTimeout(() => window.location.reload(), 800);
    }
    if (state.error) {
      toast.error(state.error);
    }
  }, [state]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 mb-2">
            <UtensilsCrossed className="h-7 w-7 text-primary" />
          </div>
          <h2 className="text-xl font-bold">Configura tu cocina</h2>
          <p className="text-sm text-muted-foreground">
            Aún no tienes una cocina asignada. Crea la tuya para empezar.
          </p>
        </div>

        <form action={formAction} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="setup-name">Nombre de la cocina *</Label>
            <Input
              id="setup-name"
              name="name"
              placeholder="Ej: Burger House Centro"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="setup-address">Dirección</Label>
            <Input
              id="setup-address"
              name="address"
              placeholder="Calle Principal 123"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="setup-phone">Teléfono</Label>
            <Input
              id="setup-phone"
              name="phone"
              placeholder="+52 55 1234 5678"
            />
          </div>

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? "Creando cocina..." : "Crear mi cocina"}
          </Button>
        </form>
      </div>
    </div>
  );
}
