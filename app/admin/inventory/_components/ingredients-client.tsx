"use client";

import { useState } from "react";
import { Plus, PackageX, AlertTriangle, CheckCircle2, Boxes } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IngredientsTable } from "./ingredients-table";
import { IngredientDialog } from "./ingredient-dialog";
import { TransactionDialog } from "./transaction-dialog";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface IngredientsClientProps {
  ingredients: any[];
  kitchenId: string;
}

type StockFilter = "all" | "ok" | "low" | "out";

function getStockStatus(ingredient: any): "ok" | "low" | "out" {
  if (Number(ingredient.current_stock) <= 0) return "out";
  if (Number(ingredient.current_stock) <= Number(ingredient.low_stock_threshold)) return "low";
  return "ok";
}

export function IngredientsClient({ ingredients, kitchenId }: IngredientsClientProps) {
  const [isIngredientDialogOpen, setIsIngredientDialogOpen] = useState(false);
  const [selectedIngredient, setSelectedIngredient] = useState<any | null>(null);

  const [isTransactionDialogOpen, setIsTransactionDialogOpen] = useState(false);
  const [transactionIngredient, setTransactionIngredient] = useState<any | null>(null);

  const [filter, setFilter] = useState<StockFilter>("all");

  // Stats
  const total = ingredients.length;
  const okCount  = ingredients.filter((i) => getStockStatus(i) === "ok").length;
  const lowCount = ingredients.filter((i) => getStockStatus(i) === "low").length;
  const outCount = ingredients.filter((i) => getStockStatus(i) === "out").length;

  // Filtrado
  const filtered =
    filter === "all"
      ? ingredients
      : ingredients.filter((i) => getStockStatus(i) === filter);

  function handleEdit(ingredient: any) {
    setSelectedIngredient(ingredient);
    setIsIngredientDialogOpen(true);
  }

  function handleTransaction(ingredient: any) {
    setTransactionIngredient(ingredient);
    setIsTransactionDialogOpen(true);
  }

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Inventario</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Registra compras, mermas y ajustes de stock de tus ingredientes.
          </p>
        </div>
        <Button onClick={() => { setSelectedIngredient(null); setIsIngredientDialogOpen(true); }}>
          <Plus className="h-4 w-4 mr-2" />
          Añadir ingrediente
        </Button>
      </div>

      {/* Tarjetas de resumen — solo si hay ingredientes */}
      {total > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            onClick={() => setFilter("all")}
            className={`rounded-lg border p-3 text-left transition-colors hover:bg-muted/60 ${
              filter === "all" ? "border-primary bg-primary/5" : "bg-card"
            }`}
          >
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Boxes className="h-4 w-4" />
              <span className="text-xs font-medium">Total</span>
            </div>
            <p className="text-2xl font-bold tabular-nums">{total}</p>
          </button>

          <button
            onClick={() => setFilter("ok")}
            className={`rounded-lg border p-3 text-left transition-colors hover:bg-muted/60 ${
              filter === "ok" ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30" : "bg-card"
            }`}
          >
            <div className="flex items-center gap-2 text-emerald-600 mb-1">
              <CheckCircle2 className="h-4 w-4" />
              <span className="text-xs font-medium">Normal</span>
            </div>
            <p className="text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{okCount}</p>
          </button>

          <button
            onClick={() => setFilter("low")}
            className={`rounded-lg border p-3 text-left transition-colors hover:bg-muted/60 ${
              filter === "low" ? "border-amber-500 bg-amber-50 dark:bg-amber-950/30" : "bg-card"
            }`}
          >
            <div className="flex items-center gap-2 text-amber-600 mb-1">
              <AlertTriangle className="h-4 w-4" />
              <span className="text-xs font-medium">Stock bajo</span>
            </div>
            <p className="text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-400">{lowCount}</p>
          </button>

          <button
            onClick={() => setFilter("out")}
            className={`rounded-lg border p-3 text-left transition-colors hover:bg-muted/60 ${
              filter === "out" ? "border-destructive bg-destructive/5" : "bg-card"
            }`}
          >
            <div className="flex items-center gap-2 text-destructive mb-1">
              <PackageX className="h-4 w-4" />
              <span className="text-xs font-medium">Sin stock</span>
            </div>
            <p className="text-2xl font-bold tabular-nums text-destructive">{outCount}</p>
          </button>
        </div>
      )}

      {/* Aviso contextual según filtro activo */}
      {filter === "low" && lowCount > 0 && (
        <div className="flex items-start gap-2 text-sm rounded-md border border-amber-300 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-amber-700 dark:text-amber-400">
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>
            Estos ingredientes están por debajo del mínimo configurado. Registra una compra para reponer stock.
          </span>
        </div>
      )}
      {filter === "out" && outCount > 0 && (
        <div className="flex items-start gap-2 text-sm rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-destructive">
          <PackageX className="h-4 w-4 mt-0.5 shrink-0" />
          <span>
            Estos ingredientes tienen stock en cero. No podrás producir los platos que los requieran.
          </span>
        </div>
      )}

      {/* Tabla */}
      <IngredientsTable
        ingredients={filtered}
        allIngredients={ingredients}
        activeFilter={filter}
        onEdit={handleEdit}
        onTransaction={handleTransaction}
        onAdd={() => { setSelectedIngredient(null); setIsIngredientDialogOpen(true); }}
        onClearFilter={() => setFilter("all")}
      />

      {/* Diálogos */}
      <IngredientDialog
        kitchenId={kitchenId}
        ingredient={selectedIngredient}
        open={isIngredientDialogOpen}
        onOpenChange={(open) => {
          setIsIngredientDialogOpen(open);
          if (!open) setSelectedIngredient(null);
        }}
      />

      {transactionIngredient && (
        <TransactionDialog
          kitchenId={kitchenId}
          ingredient={transactionIngredient}
          open={isTransactionDialogOpen}
          onOpenChange={(open) => {
            setIsTransactionDialogOpen(open);
            if (!open) setTransactionIngredient(null);
          }}
        />
      )}
    </div>
  );
}
