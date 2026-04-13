"use client";

import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { updateKitchen } from "../../actions";
import type { UpdateKitchenState } from "../../actions";

interface Kitchen {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
}

const initialState: UpdateKitchenState = {};

export function KitchenEditForm({ kitchen }: { kitchen: Kitchen }) {
  const boundAction = updateKitchen.bind(null, kitchen.id);
  const [state, formAction, isPending] = useActionState(
    boundAction,
    initialState
  );

  useEffect(() => {
    if (state.success) toast.success("Cocina actualizada.");
    if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="name">Nombre *</Label>
        <Input
          id="name"
          name="name"
          defaultValue={kitchen.name}
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="address">Dirección</Label>
        <Input
          id="address"
          name="address"
          defaultValue={kitchen.address ?? ""}
          placeholder="Calle Principal 123"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="phone">Teléfono</Label>
        <Input
          id="phone"
          name="phone"
          defaultValue={kitchen.phone ?? ""}
          placeholder="+52 55 1234 5678"
        />
      </div>

      <Button type="submit" disabled={isPending}>
        {isPending ? "Guardando..." : "Guardar cambios"}
      </Button>
    </form>
  );
}
