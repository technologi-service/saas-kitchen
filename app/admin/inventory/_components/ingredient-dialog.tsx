"use client";

import { useTransition } from "react";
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
import { createIngredient, updateIngredient, deleteIngredient } from "../actions";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface IngredientDialogProps {
  kitchenId: string;
  ingredient: any | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function IngredientDialog({
  kitchenId,
  ingredient,
  open,
  onOpenChange,
}: IngredientDialogProps) {
  const [isPending, startTransition] = useTransition();

  const isEditing = !!ingredient;

  function handleSubmit(formData: FormData) {
    const data = {
      name: formData.get("name") as string,
      unit_measure: formData.get("unit_measure") as string,
      low_stock_threshold: Number(formData.get("low_stock_threshold")),
    };

    startTransition(async () => {
      try {
        if (isEditing) {
          await updateIngredient(ingredient.id, data);
          toast.success("Ingrediente actualizado");
        } else {
          await createIngredient(kitchenId, data);
          toast.success("Ingrediente creado");
        }
        onOpenChange(false);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Error al guardar");
      }
    });
  }

  function handleDelete() {
    if (!ingredient) return;
    if (!confirm("¿Eliminar este ingrediente permanently?")) return;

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
        </DialogHeader>

        <form action={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nombre</Label>
            <Input
              id="name"
              name="name"
              required
              defaultValue={ingredient?.name ?? ""}
              placeholder="Ej. Tomate frito"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="unit_measure">Unidad de Medida</Label>
              <Input
                id="unit_measure"
                name="unit_measure"
                required
                defaultValue={ingredient?.unit_measure ?? "g"}
                placeholder="Ej. g, ml, un"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="low_stock_threshold">Alerta de Stock Bajo</Label>
              <Input
                id="low_stock_threshold"
                name="low_stock_threshold"
                type="number"
                step="0.01"
                required
                defaultValue={ingredient?.low_stock_threshold ?? 0}
              />
            </div>
          </div>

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
                Guardar
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
