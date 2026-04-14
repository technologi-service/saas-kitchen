"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Pencil, Eye, EyeOff } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toggleProductAvailability } from "../actions";
import type { Database } from "@/lib/supabase/types";

type Product = Database["public"]["Tables"]["products"]["Row"];

const fmt = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
});

interface ProductCardProps {
  product: Product;
  categoryName?: string;
  onEdit: () => void;
}

export function ProductCard({
  product,
  categoryName,
  onEdit,
}: ProductCardProps) {
  const [isPending, startTransition] = useTransition();

  function handleToggle() {
    startTransition(async () => {
      try {
        await toggleProductAvailability(product.id, !product.available);
        toast.success(
          product.available ? "Producto pausado" : "Producto activado"
        );
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Error");
      }
    });
  }

  return (
    <Card
      className={`transition-opacity overflow-hidden ${!product.available ? "opacity-60" : ""}`}
    >
      {product.image_url && (
        <div className="w-full overflow-hidden" style={{ aspectRatio: "16/9" }}>
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        </div>
      )}
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm truncate">{product.name}</h3>
            {product.description && (
              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                {product.description}
              </p>
            )}
          </div>
          <span className="text-sm font-bold text-primary shrink-0">
            {fmt.format(product.price)}
          </span>
        </div>

        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-1.5">
            {categoryName && (
              <Badge variant="secondary" className="text-[10px]">
                {categoryName}
              </Badge>
            )}
            <Badge
              variant={product.available ? "default" : "outline"}
              className="text-[10px]"
            >
              {product.available ? "Activo" : "Pausado"}
            </Badge>
          </div>

          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={handleToggle}
              disabled={isPending}
              title={product.available ? "Pausar" : "Activar"}
            >
              {product.available ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={onEdit}
              title="Editar"
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
