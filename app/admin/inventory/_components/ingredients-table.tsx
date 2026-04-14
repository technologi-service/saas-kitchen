"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Edit2, TrendingUp, Boxes, Plus, ArrowUpDown, X } from "lucide-react";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface IngredientsTableProps {
  ingredients: any[];
  allIngredients: any[];
  activeFilter: string;
  onEdit: (ingredient: any) => void;
  onTransaction: (ingredient: any) => void;
  onAdd: () => void;
  onClearFilter: () => void;
}

const fmt = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
});

function getStockStatus(ingredient: any): "ok" | "low" | "out" {
  if (Number(ingredient.current_stock) <= 0) return "out";
  if (Number(ingredient.current_stock) <= Number(ingredient.low_stock_threshold)) return "low";
  return "ok";
}

const STATUS_CONFIG = {
  ok: {
    badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400",
    label: "Normal",
    rowClass: "",
  },
  low: {
    badge: "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400",
    label: "Stock bajo",
    rowClass: "bg-amber-50/40 dark:bg-amber-950/10",
  },
  out: {
    badge: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400",
    label: "Sin stock",
    rowClass: "bg-red-50/40 dark:bg-red-950/10",
  },
};

export function IngredientsTable({
  ingredients,
  allIngredients,
  activeFilter,
  onEdit,
  onTransaction,
  onAdd,
  onClearFilter,
}: IngredientsTableProps) {
  // Estado vacío — sin ningún ingrediente creado
  if (allIngredients.length === 0) {
    return (
      <div className="text-center py-16 border border-dashed rounded-lg">
        <Boxes className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
        <p className="text-sm font-medium mb-1">Sin ingredientes registrados</p>
        <p className="text-xs text-muted-foreground mb-4 max-w-xs mx-auto">
          Agrega tu primer ingrediente para empezar a costear recetas y llevar control del stock.
        </p>
        <Button size="sm" onClick={onAdd}>
          <Plus className="h-4 w-4 mr-1" />
          Agregar primer ingrediente
        </Button>
      </div>
    );
  }

  // Estado vacío — hay ingredientes pero el filtro no muestra ninguno
  if (ingredients.length === 0) {
    const filterLabel =
      activeFilter === "ok" ? "en estado Normal" :
      activeFilter === "low" ? "con Stock bajo" :
      "Sin stock";
    return (
      <div className="text-center py-10 border border-dashed rounded-lg">
        <p className="text-sm text-muted-foreground">
          No hay ingredientes {filterLabel}.
        </p>
        <Button variant="ghost" size="sm" className="mt-2" onClick={onClearFilter}>
          <X className="h-3.5 w-3.5 mr-1" /> Ver todos
        </Button>
      </div>
    );
  }

  return (
    <div className="border rounded-lg shadow-sm overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[140px]">Estado</TableHead>
            <TableHead>Ingrediente</TableHead>
            <TableHead className="text-right">Stock actual</TableHead>
            <TableHead className="text-right hidden sm:table-cell">Costo / unidad</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {ingredients.map((ingredient) => {
            const status = getStockStatus(ingredient);
            const { badge, label, rowClass } = STATUS_CONFIG[status];
            const stock = Number(ingredient.current_stock);
            const threshold = Number(ingredient.low_stock_threshold);
            const unit = ingredient.unit_measure;

            return (
              <TableRow key={ingredient.id} className={rowClass}>
                {/* Estado */}
                <TableCell>
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${badge}`}>
                    {label}
                  </span>
                </TableCell>

                {/* Nombre */}
                <TableCell className="font-medium">
                  {ingredient.name}
                </TableCell>

                {/* Stock actual + umbral */}
                <TableCell className="text-right">
                  <div className="flex flex-col items-end gap-0.5">
                    <span className={`font-semibold tabular-nums ${
                      status === "out" ? "text-destructive" :
                      status === "low" ? "text-amber-600 dark:text-amber-400" :
                      ""
                    }`}>
                      {stock.toFixed(2)} {unit}
                    </span>
                    {threshold > 0 && (
                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        mín: {threshold.toFixed(2)} {unit}
                      </span>
                    )}
                  </div>
                </TableCell>

                {/* Costo promedio */}
                <TableCell className="text-right hidden sm:table-cell">
                  <div className="flex flex-col items-end gap-0.5">
                    <span className="tabular-nums">
                      {fmt.format(ingredient.average_cost)}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      por {unit}
                    </span>
                  </div>
                </TableCell>

                {/* Acciones */}
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5 text-xs"
                      onClick={() => onTransaction(ingredient)}
                      title="Registrar compra, merma o ajuste de stock"
                    >
                      <ArrowUpDown className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Movimiento</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-1.5 text-xs"
                      onClick={() => onEdit(ingredient)}
                      title="Editar nombre, unidad o umbral"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Editar</span>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {/* Leyenda al pie */}
      <div className="px-4 py-2.5 border-t bg-muted/20 flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
          Normal — por encima del mínimo
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-2 h-2 rounded-full bg-amber-500" />
          Stock bajo — entre 0 y el mínimo configurado
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-2 h-2 rounded-full bg-red-500" />
          Sin stock — agotado, puede afectar pedidos
        </span>
        <span className="ml-auto flex items-center gap-1">
          <TrendingUp className="h-3 w-3" />
          Mín = umbral de alerta configurado por ingrediente
        </span>
      </div>
    </div>
  );
}
