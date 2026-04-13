"use client";

import { useTransition, useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createInventoryTransaction } from "../actions";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface TransactionDialogProps {
  kitchenId: string;
  ingredient: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TransactionDialog({
  kitchenId,
  ingredient,
  open,
  onOpenChange,
}: TransactionDialogProps) {
  const [isPending, startTransition] = useTransition();
  const [type, setType] = useState<"purchase" | "waste" | "adjustment">("purchase");

  function handleSubmit(formData: FormData) {
    const rawQuantity = Number(formData.get("quantity"));
    // Ensure correct sign based on type
    const quantity = type === "purchase" ? Math.abs(rawQuantity) : -Math.abs(rawQuantity);
    const unit_cost = type === "purchase" ? Number(formData.get("unit_cost")) : 0;
    const notes = formData.get("notes") as string;

    startTransition(async () => {
      try {
        await createInventoryTransaction(kitchenId, {
          ingredient_id: ingredient.id,
          type,
          quantity,
          unit_cost,
          notes,
        });
        toast.success("Movimiento registrado");
        onOpenChange(false);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Error al registrar movimiento");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar Movimiento</DialogTitle>
          <p className="text-sm text-muted-foreground">
            Ingrediente: <strong className="text-foreground">{ingredient?.name}</strong> ({ingredient?.unit_measure})
          </p>
        </DialogHeader>

        <form action={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Tipo de Movimiento</Label>
            <Select
              value={type}
              onValueChange={(val: any) => setType(val)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="purchase">Compra / Entrada (+)</SelectItem>
                <SelectItem value="waste">Merma / Desperdicio (-)</SelectItem>
                <SelectItem value="adjustment">Ajuste Manual (+/-)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="quantity">
                Cantidad ({type === "purchase" ? "+" : type === "waste" ? "-" : "+/-"})
              </Label>
              <Input
                id="quantity"
                name="quantity"
                type="number"
                step="0.01"
                required
                placeholder="0"
              />
            </div>
            
            {type === "purchase" && (
              <div className="space-y-2">
                <Label htmlFor="unit_cost">Costo Unitario (opcional)</Label>
                <Input
                  id="unit_cost"
                  name="unit_cost"
                  type="number"
                  step="0.01"
                  defaultValue={0}
                  placeholder="0.00"
                />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notas o Referencia</Label>
            <Textarea
              id="notes"
              name="notes"
              placeholder="Ej. Factura #123, Vencimiento, etc."
              rows={2}
            />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              Registrar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
