"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IngredientsTable } from "./ingredients-table";
import { IngredientDialog } from "./ingredient-dialog";
import { TransactionDialog } from "./transaction-dialog";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface IngredientsClientProps {
  ingredients: any[];
  kitchenId: string;
}

export function IngredientsClient({ ingredients, kitchenId }: IngredientsClientProps) {
  const [isIngredientDialogOpen, setIsIngredientDialogOpen] = useState(false);
  const [selectedIngredient, setSelectedIngredient] = useState<any | null>(null);
  
  const [isTransactionDialogOpen, setIsTransactionDialogOpen] = useState(false);
  const [transactionIngredient, setTransactionIngredient] = useState<any | null>(null);

  function handleEdit(ingredient: any) {
    setSelectedIngredient(ingredient);
    setIsIngredientDialogOpen(true);
  }

  function handleTransaction(ingredient: any) {
    setTransactionIngredient(ingredient);
    setIsTransactionDialogOpen(true);
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold">Inventario & Ingredientes</h1>
        <Button onClick={() => { setSelectedIngredient(null); setIsIngredientDialogOpen(true); }}>
          <Plus className="h-4 w-4 mr-2" />
          Añadir Ingrediente
        </Button>
      </div>

      <IngredientsTable 
        ingredients={ingredients} 
        onEdit={handleEdit} 
        onTransaction={handleTransaction} 
      />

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
