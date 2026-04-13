"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { updateKitchenStatus } from "../../actions";
import type { KitchenStatus } from "@/lib/supabase/types";

interface Kitchen {
  id: string;
  status: KitchenStatus;
}

const STATUS_LABELS: Record<KitchenStatus, string> = {
  active: "Activa",
  inactive: "Inactiva",
  suspended: "Suspendida",
};

export function StatusActions({ kitchen }: { kitchen: Kitchen }) {
  const [isPending, startTransition] = useTransition();

  function setStatus(newStatus: KitchenStatus) {
    startTransition(async () => {
      try {
        await updateKitchenStatus(kitchen.id, newStatus);
        toast.success(`Estado cambiado a: ${STATUS_LABELS[newStatus]}`);
      } catch {
        toast.error("Error al cambiar el estado.");
      }
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="default"
        disabled={isPending || kitchen.status === "active"}
        onClick={() => setStatus("active")}
      >
        Activar
      </Button>
      <Button
        variant="outline"
        disabled={isPending || kitchen.status === "inactive"}
        onClick={() => setStatus("inactive")}
      >
        Desactivar
      </Button>
      <Button
        variant="destructive"
        disabled={isPending || kitchen.status === "suspended"}
        onClick={() => setStatus("suspended")}
      >
        Suspender
      </Button>
    </div>
  );
}
