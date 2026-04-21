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
import { PlusCircle, Copy, CheckCheck, LinkIcon } from "lucide-react";
import { createKitchen } from "../actions";
import type { CreateKitchenState } from "../actions";

const initialState: CreateKitchenState = {};

export function CreateKitchenDialog() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [state, formAction, isPending] = useActionState(
    createKitchen,
    initialState
  );

  useEffect(() => {
    if (state.success && !state.onboardingUrl) {
      toast.success("Cocina creada exitosamente.");
      setOpen(false);
    }
    if (state.error) {
      toast.error(state.error);
    }
  }, [state]);

  function handleCopy() {
    if (!state.onboardingUrl) return;
    navigator.clipboard.writeText(state.onboardingUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleClose() {
    setOpen(false);
    setCopied(false);
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) handleClose(); else setOpen(true); }}>
      <DialogTrigger render={<Button />}>
        <PlusCircle className="mr-2 h-4 w-4" />
        Nueva Cocina
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Crear nueva cocina</DialogTitle>
        </DialogHeader>

        {state.success && state.onboardingUrl ? (
          <div className="space-y-4 mt-2">
            <div className="rounded-lg border border-green-200 bg-green-50 p-4 space-y-3">
              <div className="flex items-center gap-2 text-green-800">
                <LinkIcon className="h-4 w-4 shrink-0" />
                <p className="text-sm font-medium">Cocina creada exitosamente</p>
              </div>
              <p className="text-sm text-green-700">
                Comparte este enlace con el administrador para que configure su cuenta. Expira en 48 horas.
              </p>
              <div className="flex gap-2">
                <Input
                  readOnly
                  value={state.onboardingUrl}
                  className="text-xs font-mono bg-white"
                  onFocus={(e) => e.target.select()}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handleCopy}
                  className="shrink-0"
                >
                  {copied ? (
                    <CheckCheck className="h-4 w-4 text-green-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
            <Button variant="outline" className="w-full" onClick={handleClose}>
              Cerrar
            </Button>
          </div>
        ) : (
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
                placeholder="admin@cocina.com"
              />
              <p className="text-xs text-muted-foreground">
                Se generará un enlace de onboarding para este correo.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="plan">Plan</Label>
              <Select name="plan" defaultValue="free">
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
        )}
      </DialogContent>
    </Dialog>
  );
}
