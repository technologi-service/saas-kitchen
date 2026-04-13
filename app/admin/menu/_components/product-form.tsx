"use client";

import { useActionState, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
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
import {
  createProduct,
  updateProduct,
  deleteProduct,
  type ActionState,
} from "../actions";
import type { Database } from "@/lib/supabase/types";

type Category = Database["public"]["Tables"]["categories"]["Row"];
type Product = Database["public"]["Tables"]["products"]["Row"];
type Ingredient = Database["public"]["Tables"]["ingredients"]["Row"];
type Recipe = Database["public"]["Tables"]["recipes"]["Row"];

interface ProductFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
  categories: Category[];
  allProducts?: Product[];
  ingredients?: Ingredient[];
  recipes?: Recipe[];
}

const initialState: ActionState = {};

export function ProductForm({
  open,
  onOpenChange,
  product,
  categories,
  allProducts = [],
  ingredients = [],
  recipes = [],
}: ProductFormProps) {
  const isEditing = !!product;

  const [localRecipes, setLocalRecipes] = useState<
    Array<{
      uid: string;
      type: "ingredient" | "product";
      itemId: string;
      quantity: string;
    }>
  >(() =>
    product && recipes.length > 0
      ? recipes.map((r) => ({
          uid: Math.random().toString(),
          type: r.ingredient_id ? "ingredient" : "product",
          itemId: r.ingredient_id || r.sub_product_id || "",
          quantity: r.quantity.toString(),
        }))
      : []
  );

  const recipesPayload = localRecipes
    .filter((r) => r.itemId && parseFloat(r.quantity) > 0)
    .map((r) => ({
      ingredient_id: r.type === "ingredient" ? r.itemId : null,
      sub_product_id: r.type === "product" ? r.itemId : null,
      quantity: parseFloat(r.quantity),
    }));

  const action = isEditing
    ? updateProduct.bind(null, product.id)
    : createProduct;

  const [state, formAction, pending] = useActionState(action, initialState);

  useEffect(() => {
    if (state.success) {
      toast.success(isEditing ? "Producto actualizado" : "Producto creado");
      onOpenChange(false);
    }
    if (state.error) {
      toast.error(state.error);
    }
  }, [state, isEditing, onOpenChange]);

  async function handleDelete() {
    if (!product) return;
    if (!confirm("¿Eliminar este producto?")) return;
    try {
      await deleteProduct(product.id);
      toast.success("Producto eliminado");
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error al eliminar");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Editar producto" : "Nuevo producto"}
          </DialogTitle>
        </DialogHeader>
        <form action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="product-name">Nombre</Label>
            <Input
              id="product-name"
              name="name"
              defaultValue={product?.name ?? ""}
              placeholder="Ej: Hamburguesa clásica"
              required
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="product-description">Descripción</Label>
            <Input
              id="product-description"
              name="description"
              defaultValue={product?.description ?? ""}
              placeholder="Descripción opcional"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="product-price">Precio (MXN)</Label>
              <Input
                id="product-price"
                name="price"
                type="number"
                step="0.01"
                min="0"
                defaultValue={product?.price ?? ""}
                placeholder="0.00"
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Categoría</Label>
              <Select
                name="category_id"
                defaultValue={product?.category_id ?? "none"}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sin categoría" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sin categoría</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {isEditing && (
            <input
              type="hidden"
              name="available"
              value={product.available ? "true" : "false"}
            />
          )}

          <input type="hidden" name="recipes" value={JSON.stringify(recipesPayload)} />

          {/* Escandallos (Receta) */}
          <div className="space-y-4 border-t pt-4 mt-4">
            <div className="flex items-center justify-between">
              <Label>Escandallo (Ingredientes / Sub-productos)</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setLocalRecipes([
                    ...localRecipes,
                    {
                      uid: Math.random().toString(),
                      type: "ingredient",
                      itemId: "",
                      quantity: "1",
                    },
                  ])
                }
              >
                <Plus className="h-4 w-4 mr-1" /> Agregar
              </Button>
            </div>
            
            {localRecipes.length > 0 ? (
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {localRecipes.map((item, index) => (
                  <div key={item.uid} className="flex gap-2 items-center">
                    <Select
                      value={item.type}
                      onValueChange={(val) => {
                        const newRecipes = [...localRecipes];
                        newRecipes[index] = { ...item, type: val as "ingredient" | "product", itemId: "" };
                        setLocalRecipes(newRecipes);
                      }}
                    >
                      <SelectTrigger className="w-[130px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ingredient">Ingrediente</SelectItem>
                        <SelectItem value="product">Sub-producto</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select
                      value={item.itemId}
                      onValueChange={(val) => {
                        const newRecipes = [...localRecipes];
                        newRecipes[index].itemId = val || "";
                        setLocalRecipes(newRecipes);
                      }}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Seleccionar..." />
                      </SelectTrigger>
                      <SelectContent>
                        {item.type === "ingredient"
                          ? ingredients.map((ing) => (
                              <SelectItem key={ing.id} value={ing.id}>
                                {ing.name} ({ing.unit_measure})
                              </SelectItem>
                            ))
                          : allProducts.filter(p => p.id !== product?.id).map((p) => (
                              <SelectItem key={p.id} value={p.id}>
                                {p.name}
                              </SelectItem>
                            ))}
                      </SelectContent>
                    </Select>

                    <Input
                      type="number"
                      step="0.0001"
                      min="0"
                      className="w-[100px]"
                      placeholder="Cant."
                      value={item.quantity}
                      onChange={(e) => {
                        const newRecipes = [...localRecipes];
                        newRecipes[index].quantity = e.target.value;
                        setLocalRecipes(newRecipes);
                      }}
                    />

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-destructive h-10 w-10 shrink-0"
                      onClick={() => {
                        const newRecipes = [...localRecipes];
                        newRecipes.splice(index, 1);
                        setLocalRecipes(newRecipes);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-2">
                Sin componentes asignados (opcional).
              </p>
            )}
          </div>

          <div className="flex gap-2">
            {isEditing && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={handleDelete}
              >
                Eliminar
              </Button>
            )}
            <div className="flex-1" />
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Guardando…" : isEditing ? "Actualizar" : "Crear"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
