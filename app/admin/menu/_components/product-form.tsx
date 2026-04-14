"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ImagePlus, Plus, Trash2, X } from "lucide-react";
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

  // null = sin cambio, "__removed__" = usuario quitó la imagen, objectURL = nuevo archivo
  const [previewOverride, setPreviewOverride] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const displayImage =
    previewOverride === "__removed__"
      ? null
      : previewOverride ?? product?.image_url ?? null;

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
          {/* Foto del producto */}
          <div className="space-y-2">
            <Label>Foto del producto</Label>
            <div
              className="relative w-full rounded-md border overflow-hidden bg-muted cursor-pointer group"
              style={{ aspectRatio: "16/9" }}
              onClick={() => fileInputRef.current?.click()}
            >
              {displayImage ? (
                <>
                  <img
                    src={displayImage}
                    alt="preview"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <span className="text-white text-xs font-medium">Cambiar foto</span>
                  </div>
                  <button
                    type="button"
                    className="absolute top-1 right-1 bg-black/60 rounded-full p-0.5 text-white hover:bg-black/80"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPreviewOverride("__removed__");
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center h-full gap-1.5 text-muted-foreground group-hover:text-foreground transition-colors">
                  <ImagePlus className="h-8 w-8" />
                  <span className="text-xs">Agregar foto</span>
                </div>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              name="image"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setPreviewOverride(URL.createObjectURL(f));
              }}
            />
            {/* Preservar URL existente si no se cambió ni eliminó la imagen */}
            {product?.image_url && previewOverride === null && (
              <input type="hidden" name="existing_image_url" value={product.image_url} />
            )}
          </div>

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
                items={{ none: "Sin categoría", ...Object.fromEntries(categories.map((c) => [c.id, c.name])) }}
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

          {/* Receta del producto */}
          <div className="space-y-4 border-t pt-4 mt-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium leading-none">Receta del producto</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Ingredientes y cantidades que se consumen al vender una unidad.
                  El inventario se descuenta automáticamente con cada venta.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0"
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
                <Plus className="h-4 w-4 mr-1" /> Añadir línea
              </Button>
            </div>

            {localRecipes.length > 0 ? (
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {localRecipes.map((item, index) => {
                  // Unidad del ingrediente seleccionado (para mostrar junto a la cantidad)
                  const selectedIngredient =
                    item.type === "ingredient"
                      ? ingredients.find((ing) => ing.id === item.itemId)
                      : null;
                  const unitLabel = selectedIngredient?.unit_measure ?? "";

                  return (
                    <div key={item.uid} className="flex gap-2 items-center">
                      <Select
                        value={item.type}
                        onValueChange={(val) => {
                          const newRecipes = [...localRecipes];
                          newRecipes[index] = { ...item, type: val as "ingredient" | "product", itemId: "" };
                          setLocalRecipes(newRecipes);
                        }}
                        items={{ ingredient: "Ingrediente", product: "Sub-producto" }}
                      >
                        <SelectTrigger className="w-[130px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ingredient">Ingrediente</SelectItem>
                          <SelectItem value="product" title="Otro producto del menú que forma parte de éste (ej: salsa base)">
                            Sub-producto
                          </SelectItem>
                        </SelectContent>
                      </Select>

                      <Select
                        value={item.itemId}
                        onValueChange={(val) => {
                          const newRecipes = [...localRecipes];
                          newRecipes[index].itemId = val || "";
                          setLocalRecipes(newRecipes);
                        }}
                        items={
                          item.type === "ingredient"
                            ? Object.fromEntries(ingredients.map((ing) => [ing.id, `${ing.name} (${ing.unit_measure})`]))
                            : Object.fromEntries(allProducts.filter((p) => p.id !== product?.id).map((p) => [p.id, p.name]))
                        }
                      >
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder="Seleccionar…" />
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

                      {/* Cantidad + unidad del ingrediente */}
                      <div className="flex items-center gap-1 w-[110px]">
                        <Input
                          type="number"
                          step="0.0001"
                          min="0"
                          placeholder="Cant."
                          value={item.quantity}
                          onChange={(e) => {
                            const newRecipes = [...localRecipes];
                            newRecipes[index].quantity = e.target.value;
                            setLocalRecipes(newRecipes);
                          }}
                        />
                        {unitLabel && (
                          <span className="text-xs text-muted-foreground shrink-0">{unitLabel}</span>
                        )}
                      </div>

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
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-3 rounded-md border border-dashed">
                Sin receta asignada — el inventario no se descontará al vender este producto.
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
