"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { deleteKitchen } from "../../actions";

export function DeleteKitchenButton({
  kitchenId,
  kitchenName,
}: {
  kitchenId: string;
  kitchenName: string;
}) {
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      try {
        await deleteKitchen(kitchenId);
      } catch {
        toast.error("Error al eliminar la cocina.");
      }
    });
  }

  return (
    <Dialog>
      <DialogTrigger render={<Button variant="destructive" size="sm" />}>
        <Trash2 className="h-4 w-4 mr-2" />
        Eliminar cocina
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>¿Eliminar &ldquo;{kitchenName}&rdquo;?</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Esta acción eliminará permanentemente la cocina, cancelará su
          suscripción en Stripe y borrará todos sus datos. No se puede deshacer.
        </p>
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" disabled={isPending}>
            Cancelar
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={isPending}
          >
            {isPending ? "Eliminando..." : "Sí, eliminar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
