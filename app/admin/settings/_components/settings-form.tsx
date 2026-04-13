"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  updateKitchenSettings,
  type SettingsActionState,
} from "../actions";
import type { Database } from "@/lib/supabase/types";

type Kitchen = Database["public"]["Tables"]["kitchens"]["Row"];

interface SettingsFormProps {
  kitchen: Kitchen;
}

const initialState: SettingsActionState = {};

export function SettingsForm({ kitchen }: SettingsFormProps) {
  const [state, formAction, pending] = useActionState(
    updateKitchenSettings,
    initialState
  );

  useEffect(() => {
    if (state.success) {
      toast.success("Datos actualizados");
    }
    if (state.error) {
      toast.error(state.error);
    }
  }, [state]);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="kitchen-name">Nombre</Label>
        <Input
          id="kitchen-name"
          name="name"
          defaultValue={kitchen.name}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="kitchen-address">Dirección</Label>
        <Input
          id="kitchen-address"
          name="address"
          defaultValue={kitchen.address ?? ""}
          placeholder="Dirección de la cocina"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="kitchen-phone">Teléfono</Label>
        <Input
          id="kitchen-phone"
          name="phone"
          defaultValue={kitchen.phone ?? ""}
          placeholder="+52 55 1234 5678"
        />
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : "Guardar cambios"}
        </Button>
      </div>
    </form>
  );
}
