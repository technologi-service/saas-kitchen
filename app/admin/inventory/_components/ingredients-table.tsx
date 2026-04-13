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
import { Edit2, PackagePlus, AlertTriangle } from "lucide-react";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface IngredientsTableProps {
  ingredients: any[];
  onEdit: (ingredient: any) => void;
  onTransaction: (ingredient: any) => void;
}

const fmt = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
});

export function IngredientsTable({ ingredients, onEdit, onTransaction }: IngredientsTableProps) {
  if (ingredients.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground border border-dashed rounded-lg">
        <p>No hay ingredientes registrados.</p>
      </div>
    );
  }

  return (
    <div className="border rounded-lg shadow-sm overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nombre</TableHead>
            <TableHead>Unidad</TableHead>
            <TableHead className="text-right">Stock Actual</TableHead>
            <TableHead className="text-right">Costo Promedio</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {ingredients.map((ingredient) => {
            const isLowStock =
              ingredient.current_stock <= ingredient.low_stock_threshold;

            return (
              <TableRow key={ingredient.id}>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    {ingredient.name}
                    {isLowStock && (
                      <AlertTriangle className="h-4 w-4 text-destructive" />
                    )}
                  </div>
                </TableCell>
                <TableCell>{ingredient.unit_measure}</TableCell>
                <TableCell className="text-right">
                  <span className={isLowStock ? "text-destructive font-bold" : ""}>
                    {Number(ingredient.current_stock).toFixed(2)}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  {fmt.format(ingredient.average_cost)}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onTransaction(ingredient)}
                      title="Registrar movimiento (Compra/Merma)"
                    >
                      <PackagePlus className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onEdit(ingredient)}
                      title="Editar ingrediente"
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
