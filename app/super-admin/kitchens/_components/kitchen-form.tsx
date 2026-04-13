"use client";

import { useActionState, useEffect, useState } from "react";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { PlusCircle } from "lucide-react";
import { createKitchen } from "../actions";
import type { CreateKitchenState } from "../actions";

const initialState: CreateKitchenState = {};

export function CreateKitchenDialog() {
  const [open, setOpen] = useState(false);
  const [state, formAction, isPending] = useActionState(
    createKitchen,
    initialState
  );

  useEffect(() => {
    if (state.success) {
      toast.success("Cocina creada exitosamente.");
      setOpen(false);
    }
    if (state.error) {
      toast.error(state.error);
    }
  }, [state]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <PlusCircle className="mr-2 h-4 w-4" />
        Nueva Cocina
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Crear nueva cocina</DialogTitle>
        </DialogHeader>
        <form action={formAction} className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label htmlFor="name">Nombre *</Label>
            <Input
              id="name"
              name="name"
              placeholder="Ej: Burger House Centro"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="admin_email">Email del admin</Label>
            <Input
              id="admin_email"
              name="admin_email"
              type="email"
              placeholder="admin@cocina.com (para Stripe)"
            />
            <p className="text-xs text-muted-foreground">
              Necesario para crear el cliente en Stripe.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="plan">Plan</Label>
            <Select name="plan" defaultValue="starter">
              <SelectTrigger id="plan">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="starter">Starter</SelectItem>
                <SelectItem value="pro">Pro</SelectItem>
                <SelectItem value="enterprise">Enterprise</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="address">Dirección</Label>
            <Input
              id="address"
              name="address"
              placeholder="Calle Principal 123"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="phone">Teléfono</Label>
            <Input id="phone" name="phone" placeholder="+52 55 1234 5678" />
          </div>

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? "Creando..." : "Crear cocina"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
