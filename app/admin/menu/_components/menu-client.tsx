"use client";

import { useState } from "react";
import { Plus, UtensilsCrossed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CategoryForm } from "./category-form";
import { ProductForm } from "./product-form";
import { ProductCard } from "./product-card";
import type { Database } from "@/lib/supabase/types";

type Category = Database["public"]["Tables"]["categories"]["Row"];
type Product = Database["public"]["Tables"]["products"]["Row"];
type Ingredient = Database["public"]["Tables"]["ingredients"]["Row"];
type Recipe = Database["public"]["Tables"]["recipes"]["Row"];

interface MenuClientProps {
  categories: Category[];
  products: Product[];
  ingredients: Ingredient[];
  recipes: Recipe[];
}

export function MenuClient({ categories, products, ingredients, recipes }: MenuClientProps) {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const filteredProducts = activeCategory
    ? products.filter((p) => p.category_id === activeCategory)
    : products;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Menú</h1>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setEditingCategory(null);
              setShowCategoryForm(true);
            }}
          >
            <Plus className="h-4 w-4 mr-1" />
            Categoría
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setEditingProduct(null);
              setShowProductForm(true);
            }}
          >
            <Plus className="h-4 w-4 mr-1" />
            Producto
          </Button>
        </div>
      </div>

      {/* Filtro por categorías */}
      {categories.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setActiveCategory(null)}
            className={`
              px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
              ${
                activeCategory === null
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }
            `}
          >
            Todos
            <Badge variant="secondary" className="ml-1.5 text-[10px] px-1.5">
              {products.length}
            </Badge>
          </button>
          {categories.map((cat) => {
            const count = products.filter(
              (p) => p.category_id === cat.id
            ).length;
            return (
              <button
                key={cat.id}
                onClick={() =>
                  setActiveCategory(
                    activeCategory === cat.id ? null : cat.id
                  )
                }
                onDoubleClick={() => {
                  setEditingCategory(cat);
                  setShowCategoryForm(true);
                }}
                className={`
                  px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
                  ${
                    activeCategory === cat.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }
                `}
                title="Doble clic para editar"
              >
                {cat.name}
                <Badge
                  variant="secondary"
                  className="ml-1.5 text-[10px] px-1.5"
                >
                  {count}
                </Badge>
              </button>
            );
          })}
          {/* Productos sin categoría */}
          {products.some((p) => !p.category_id) && (
            <button
              onClick={() => setActiveCategory("uncategorized")}
              className={`
                px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
                ${
                  activeCategory === "uncategorized"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }
              `}
            >
              Sin categoría
              <Badge
                variant="secondary"
                className="ml-1.5 text-[10px] px-1.5"
              >
                {products.filter((p) => !p.category_id).length}
              </Badge>
            </button>
          )}
        </div>
      )}

      {/* Grid de productos */}
      {filteredProducts.length === 0 ? (
        <div className="text-center py-16 border border-dashed rounded-lg">
          <UtensilsCrossed className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
          {products.length === 0 ? (
            <>
              <p className="text-sm font-medium mb-1">Tu menú está vacío</p>
              <p className="text-xs text-muted-foreground mb-4">
                Crea tu primer producto para empezar a recibir pedidos.
              </p>
              <Button
                size="sm"
                onClick={() => { setEditingProduct(null); setShowProductForm(true); }}
              >
                <Plus className="h-4 w-4 mr-1" />
                Crear primer producto
              </Button>
            </>
          ) : (
            <>
              <p className="text-sm font-medium mb-1">Sin productos en esta categoría</p>
              <p className="text-xs text-muted-foreground mb-4">
                Agrega un producto o cambia el filtro de categoría.
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => { setEditingProduct(null); setShowProductForm(true); }}
              >
                <Plus className="h-4 w-4 mr-1" />
                Agregar producto aquí
              </Button>
            </>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(activeCategory === "uncategorized"
            ? products.filter((p) => !p.category_id)
            : filteredProducts
          ).map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              categoryName={
                categories.find((c) => c.id === product.category_id)?.name
              }
              onEdit={() => {
                setEditingProduct(product);
                setShowProductForm(true);
              }}
            />
          ))}
        </div>
      )}

      {/* Dialogs */}
      <CategoryForm
        open={showCategoryForm}
        onOpenChange={setShowCategoryForm}
        category={editingCategory}
      />

      <ProductForm
        key={editingProduct?.id ?? "new"}
        open={showProductForm}
        onOpenChange={setShowProductForm}
        product={editingProduct}
        categories={categories}
        allProducts={products}
        ingredients={ingredients}
        recipes={recipes.filter(r => editingProduct ? r.parent_product_id === editingProduct.id : false)}
      />
    </div>
  );
}
