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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createIngredient, updateIngredient, deleteIngredient } from "../actions";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface IngredientDialogProps {
  kitchenId: string;
  ingredient: any | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Unidades de medida más comunes en cocina
const UNIT_OPTIONS = [
  { value: "g",       label: "g — gramos" },
  { value: "kg",      label: "kg — kilogramos" },
  { value: "ml",      label: "ml — mililitros" },
  { value: "L",       label: "L — litros" },
  { value: "pza",     label: "pza — pieza / unidad" },
  { value: "taza",    label: "taza — taza" },
  { value: "cda",     label: "cda — cucharada" },
  { value: "sobre",   label: "sobre / paquete" },
  { value: "porción", label: "porción" },
  { value: "__otro__", label: "Otro (escribir)…" },
];

const KNOWN_UNITS = UNIT_OPTIONS.map((u) => u.value).filter((v) => v !== "__otro__");

export function IngredientDialog({
  kitchenId,
  ingredient,
  open,
  onOpenChange,
}: IngredientDialogProps) {
  const [isPending, startTransition] = useTransition();
  const isEditing = !!ingredient;

  // Estado para unidad de medida
  const existingUnit = ingredient?.unit_measure ?? "g";
  const isKnownUnit = KNOWN_UNITS.includes(existingUnit);
  const [selectedUnit, setSelectedUnit] = useState(isKnownUnit ? existingUnit : "__otro__");
  const [customUnit, setCustomUnit] = useState(isKnownUnit ? "" : existingUnit);

  // Estado para threshold (para mostrar la unidad en el helper text)
  const activeUnit = selectedUnit === "__otro__" ? customUnit : selectedUnit;

  function handleSubmit(formData: FormData) {
    const unit_measure = selectedUnit === "__otro__" ? customUnit.trim() : selectedUnit;

    if (!unit_measure) {
      toast.error("Especifica la unidad de medida");
      return;
    }

    const data = {
      name: formData.get("name") as string,
      unit_measure,
      low_stock_threshold: Number(formData.get("low_stock_threshold")),
      initial_stock: !isEditing ? Number(formData.get("initial_stock") ?? 0) : undefined,
      initial_cost: !isEditing ? Number(formData.get("initial_cost") ?? 0) : undefined,
    };

    startTransition(async () => {
      try {
        if (isEditing) {
          await updateIngredient(ingredient.id, data);
          toast.success("Ingrediente actualizado");
        } else {
          await createIngredient(kitchenId, data);
          toast.success(
            data.initial_stock && data.initial_stock > 0
              ? `Ingrediente creado con ${data.initial_stock} ${unit_measure} de stock inicial`
              : "Ingrediente creado"
          );
        }
        onOpenChange(false);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Error al guardar");
      }
    });
  }

  function handleDelete() {
    if (!ingredient) return;
    if (!confirm("¿Eliminar este ingrediente permanentemente?")) return;

    startTransition(async () => {
      try {
        await deleteIngredient(ingredient.id);
        toast.success("Ingrediente eliminado");
        onOpenChange(false);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Error al eliminar");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Editar Ingrediente" : "Nuevo Ingrediente"}
          </DialogTitle>
          <p className="text-sm text-muted-foreground">
            {isEditing
              ? "Cambia el nombre, unidad o umbral de alerta. El stock no se modifica aquí — usa el botón de movimiento en la tabla."
              : "Registra el ingrediente que usarás en tus recetas. Puedes añadir el stock actual al crearlo."}
          </p>
        </DialogHeader>

        <form key={ingredient?.id ?? "new"} action={handleSubmit} className="space-y-4">
          {/* Nombre */}
          <div className="space-y-2">
            <Label htmlFor="name">Nombre del ingrediente</Label>
            <Input
              id="name"
              name="name"
              required
              defaultValue={ingredient?.name ?? ""}
              placeholder="Ej: Tomate, Harina, Aceite de oliva…"
              autoFocus
            />
          </div>

          {/* Unidad de medida */}
          <div className="space-y-2">
            <Label>Unidad de medida</Label>
            <Select
              value={selectedUnit}
              onValueChange={setSelectedUnit}
              items={Object.fromEntries(UNIT_OPTIONS.map((u) => [u.value, u.label]))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {UNIT_OPTIONS.map((u) => (
                  <SelectItem key={u.value} value={u.value}>
                    {u.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedUnit === "__otro__" && (
              <Input
                value={customUnit}
                onChange={(e) => setCustomUnit(e.target.value)}
                placeholder="Escribe la unidad (ej: rama, hoja, lata…)"
                autoFocus
              />
            )}
            <p className="text-xs text-muted-foreground">
              Todas las cantidades de este ingrediente se expresarán en esta unidad.
            </p>
          </div>

          {/* Umbral de alerta de stock */}
          <div className="space-y-2">
            <Label htmlFor="low_stock_threshold">
              Alerta de stock bajo
              {activeUnit ? ` (en ${activeUnit})` : ""}
            </Label>
            <Input
              id="low_stock_threshold"
              name="low_stock_threshold"
              type="number"
              step="0.01"
              min="0"
              required
              defaultValue={ingredient?.low_stock_threshold ?? 0}
              placeholder="Ej: 500"
            />
            <p className="text-xs text-muted-foreground">
              Cuando el stock caiga por debajo de este valor verás una alerta{activeUnit ? ` (⚠ menos de ${activeUnit})` : ""}.
              Pon 0 si no quieres alertas.
            </p>
          </div>

          {/* Stock inicial — solo al crear */}
          {!isEditing && (
            <div className="border-t pt-4 space-y-3">
              <p className="text-sm font-medium">Stock inicial (opcional)</p>
              <p className="text-xs text-muted-foreground -mt-1">
                Si ya tienes este ingrediente en cocina, regístralo aquí para que el inventario arranque con el valor correcto.
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="initial_stock">
                    Cantidad{activeUnit ? ` (${activeUnit})` : ""}
                  </Label>
                  <Input
                    id="initial_stock"
                    name="initial_stock"
                    type="number"
                    step="0.01"
                    min="0"
                    defaultValue={0}
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="initial_cost">Costo unitario (opcional)</Label>
                  <Input
                    id="initial_cost"
                    name="initial_cost"
                    type="number"
                    step="0.01"
                    min="0"
                    defaultValue={0}
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Acciones */}
          <div className="flex justify-between pt-4">
            {isEditing ? (
              <Button
                type="button"
                variant="destructive"
                disabled={isPending}
                onClick={handleDelete}
              >
                Eliminar
              </Button>
            ) : (
              <div />
            )}
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isPending}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Guardando…" : isEditing ? "Guardar cambios" : "Crear ingrediente"}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
