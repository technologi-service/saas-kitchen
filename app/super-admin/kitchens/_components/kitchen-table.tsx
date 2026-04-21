"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Pencil } from "lucide-react";
import { updateKitchenStatus } from "../actions";
import type { KitchenStatus, KitchenPlan } from "@/lib/supabase/types";

interface Kitchen {
  id: string;
  name: string;
  slug: string;
  plan: KitchenPlan;
  status: KitchenStatus;
  created_at: string;
}

interface KitchenTableProps {
  kitchens: Kitchen[];
}

const STATUS_LABELS: Record<KitchenStatus, string> = {
  active: "Activa",
  inactive: "Inactiva",
  suspended: "Suspendida",
};

const STATUS_VARIANTS: Record<
  KitchenStatus,
  "default" | "secondary" | "destructive"
> = {
  active: "default",
  inactive: "secondary",
  suspended: "destructive",
};

const PLAN_LABELS: Record<KitchenPlan, string> = {
  free: "Gratis",
  starter: "Starter",
  pro: "Pro",
  enterprise: "Enterprise",
};

const PLAN_VARIANTS: Record<KitchenPlan, "default" | "secondary" | "outline"> =
  {
    free: "secondary",
    starter: "secondary",
    pro: "default",
    enterprise: "outline",
  };

function StatusToggleButton({ kitchen }: { kitchen: Kitchen }) {
  const [isPending, startTransition] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const isSuspending = kitchen.status === "active";
  const nextStatus: KitchenStatus = isSuspending ? "suspended" : "active";
  const label = isSuspending ? "Suspender" : "Activar";

  function doTransition() {
    startTransition(async () => {
      try {
        await updateKitchenStatus(kitchen.id, nextStatus);
        toast.success(
          nextStatus === "active" ? "Cocina activada." : "Cocina suspendida."
        );
      } catch {
        toast.error("Error al cambiar el estado.");
      }
    });
  }

  if (isSuspending) {
    return (
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogTrigger
          render={
            <Button size="sm" variant="destructive" disabled={isPending} />
          }
        >
          {isPending ? "..." : label}
        </DialogTrigger>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>¿Suspender &ldquo;{kitchen.name}&rdquo;?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            La cocina quedará inaccesible para sus usuarios. Puedes reactivarla
            en cualquier momento desde el detalle.
          </p>
          <div className="flex justify-end gap-2 mt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={isPending}
              onClick={() => {
                setConfirmOpen(false);
                doTransition();
              }}
            >
              Sí, suspender
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Button
      size="sm"
      variant="default"
      onClick={doTransition}
      disabled={isPending}
    >
      {isPending ? "..." : label}
    </Button>
  );
}

export function KitchenTable({ kitchens }: KitchenTableProps) {
  if (kitchens.length === 0) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        No hay cocinas registradas aún.
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nombre</TableHead>
          <TableHead>Slug</TableHead>
          <TableHead>Plan</TableHead>
          <TableHead>Estado</TableHead>
          <TableHead>Creada</TableHead>
          <TableHead className="text-right">Acciones</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {kitchens.map((kitchen) => (
          <TableRow key={kitchen.id}>
            <TableCell className="font-medium">{kitchen.name}</TableCell>
            <TableCell className="text-muted-foreground text-sm font-mono">
              {kitchen.slug}
            </TableCell>
            <TableCell>
              <Badge variant={PLAN_VARIANTS[kitchen.plan]}>
                {PLAN_LABELS[kitchen.plan]}
              </Badge>
            </TableCell>
            <TableCell>
              <Badge variant={STATUS_VARIANTS[kitchen.status]}>
                {STATUS_LABELS[kitchen.status]}
              </Badge>
            </TableCell>
            <TableCell className="text-muted-foreground text-sm">
              {new Date(kitchen.created_at).toLocaleDateString("es-MX", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </TableCell>
            <TableCell className="text-right">
              <div className="flex items-center justify-end gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  nativeButton={false}
                  render={
                    <Link href={`/super-admin/kitchens/${kitchen.id}`} />
                  }
                >
                  <Pencil className="h-4 w-4" />
                  <span className="sr-only">Editar</span>
                </Button>
                <StatusToggleButton kitchen={kitchen} />
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
