"use client";

import { useTransition, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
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

const TYPE_INFO = {
  purchase: {
    label: "Compra / Entrada",
    icon: ArrowUp,
    color: "text-emerald-600",
    sign: "+",
    description: "Stock que llega a tu cocina (proveedor, mercado). Suma al inventario.",
    quantityLabel: "Cantidad recibida",
    quantityPlaceholder: "Ej: 1000",
    quantityHint: "Siempre positivo — se sumará al stock actual.",
  },
  waste: {
    label: "Merma / Desperdicio",
    icon: ArrowDown,
    color: "text-red-500",
    sign: "−",
    description: "Producto vencido, derramado o inutilizable. Se descuenta del inventario.",
    quantityLabel: "Cantidad a descontar",
    quantityPlaceholder: "Ej: 200",
    quantityHint: "Siempre positivo — se restará del stock actual.",
  },
  adjustment: {
    label: "Ajuste Manual",
    icon: ArrowUpDown,
    color: "text-amber-600",
    sign: "±",
    description: "Corrige diferencias entre el inventario registrado y el real tras un conteo físico.",
    quantityLabel: "Diferencia (+  o  −)",
    quantityPlaceholder: "Ej: +50 o -30",
    quantityHint: "Escribe un número positivo para sumar o negativo para restar.",
  },
};

export function TransactionDialog({
  kitchenId,
  ingredient,
  open,
  onOpenChange,
}: TransactionDialogProps) {
  const [isPending, startTransition] = useTransition();
  const [type, setType] = useState<"purchase" | "waste" | "adjustment">("purchase");
  const [quantityInput, setQuantityInput] = useState("");

  const currentStock = Number(ingredient?.current_stock ?? 0);
  const parsedQty = parseFloat(quantityInput) || 0;

  // Calcular la cantidad final con el signo correcto según el tipo
  function getSignedQuantity(raw: number): number {
    if (type === "purchase") return Math.abs(raw);
    if (type === "waste") return -Math.abs(raw);
    return raw; // adjustment: el usuario controla el signo
  }

  const projectedStock = currentStock + getSignedQuantity(parsedQty);
  const showProjection = quantityInput !== "" && parsedQty !== 0;

  const info = TYPE_INFO[type];
  const Icon = info.icon;

  function handleSubmit(formData: FormData) {
    const raw = parseFloat(formData.get("quantity") as string);
    if (isNaN(raw) || raw === 0) {
      toast.error("Ingresa una cantidad distinta de cero");
      return;
    }

    const quantity = getSignedQuantity(raw);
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
        toast.success(
          `Movimiento registrado — stock ${quantity >= 0 ? "+" : ""}${quantity.toFixed(2)} ${ingredient.unit_measure}`
        );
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
          <DialogTitle>Registrar Movimiento de Inventario</DialogTitle>
          <div className="flex items-baseline gap-2 text-sm">
            <span className="text-muted-foreground">Ingrediente:</span>
            <strong className="text-foreground">{ingredient?.name}</strong>
            <span className="text-muted-foreground">·</span>
            <span className="text-muted-foreground">
              Stock actual:{" "}
              <strong className="text-foreground font-semibold">
                {currentStock.toFixed(2)} {ingredient?.unit_measure}
              </strong>
            </span>
          </div>
        </DialogHeader>

        <form action={handleSubmit} className="space-y-4">
          {/* Tipo de movimiento */}
          <div className="space-y-2">
            <Label>Tipo de movimiento</Label>
            <Select
              value={type}
              onValueChange={(val: any) => {
                setType(val);
                setQuantityInput("");
              }}
              items={{
                purchase:   "Compra / Entrada (+)",
                waste:      "Merma / Desperdicio (−)",
                adjustment: "Ajuste Manual (±)",
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="purchase">Compra / Entrada (+)</SelectItem>
                <SelectItem value="waste">Merma / Desperdicio (−)</SelectItem>
                <SelectItem value="adjustment">Ajuste Manual (±)</SelectItem>
              </SelectContent>
            </Select>
            {/* Descripción del tipo seleccionado */}
            <div className={`flex items-start gap-2 text-xs rounded-md p-2 bg-muted/60 ${info.color}`}>
              <Icon className="h-3.5 w-3.5 mt-0.5 shrink-0" />
              <span>{info.description}</span>
            </div>
          </div>

          {/* Cantidad + Costo */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="quantity">
                {info.quantityLabel} ({ingredient?.unit_measure})
              </Label>
              <Input
                id="quantity"
                name="quantity"
                type="number"
                step="0.01"
                required
                placeholder={info.quantityPlaceholder}
                value={quantityInput}
                onChange={(e) => setQuantityInput(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">{info.quantityHint}</p>
            </div>

            {type === "purchase" && (
              <div className="space-y-2">
                <Label htmlFor="unit_cost">
                  Costo por {ingredient?.unit_measure} (opcional)
                </Label>
                <Input
                  id="unit_cost"
                  name="unit_cost"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={0}
                  placeholder="0.00"
                />
                <p className="text-xs text-muted-foreground">
                  Actualiza el costo promedio del ingrediente.
                </p>
              </div>
            )}
          </div>

          {/* Stock proyectado */}
          {showProjection && (
            <div className={`rounded-md border px-3 py-2 text-sm flex items-center justify-between ${
              projectedStock < 0 ? "border-destructive/50 bg-destructive/5" : "border-border bg-muted/40"
            }`}>
              <span className="text-muted-foreground">Stock resultante:</span>
              <span className={`font-semibold tabular-nums ${projectedStock < 0 ? "text-destructive" : ""}`}>
                {projectedStock.toFixed(2)} {ingredient?.unit_measure}
                {projectedStock < 0 && " ⚠ quedaría negativo"}
              </span>
            </div>
          )}

          {/* Notas */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notas o referencia (opcional)</Label>
            <Textarea
              id="notes"
              name="notes"
              placeholder="Ej: Factura #123, proveedor Dispromar, caducidad 2026-05…"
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
              {isPending ? "Registrando…" : "Registrar movimiento"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
