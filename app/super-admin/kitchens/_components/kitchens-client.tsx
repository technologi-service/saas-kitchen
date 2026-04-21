"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { KitchenTable } from "./kitchen-table";
import { Search } from "lucide-react";
import type { KitchenPlan, KitchenStatus } from "@/lib/supabase/types";

interface Kitchen {
  id: string;
  name: string;
  slug: string;
  plan: KitchenPlan;
  status: KitchenStatus;
  created_at: string;
}

interface Props {
  kitchens: Kitchen[];
}

export function KitchensClient({ kitchens }: Props) {
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const filtered = kitchens.filter((k) => {
    const matchesSearch =
      search.trim() === "" ||
      k.name.toLowerCase().includes(search.toLowerCase()) ||
      k.slug.toLowerCase().includes(search.toLowerCase());

    const matchesPlan = planFilter === "all" || k.plan === planFilter;
    const matchesStatus = statusFilter === "all" || k.status === statusFilter;

    return matchesSearch && matchesPlan && matchesStatus;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Buscar por nombre o slug…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={planFilter} onValueChange={(v) => setPlanFilter(v ?? "all")}>
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue placeholder="Plan" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los planes</SelectItem>
            <SelectItem value="free">Gratis</SelectItem>
            <SelectItem value="starter">Starter</SelectItem>
            <SelectItem value="pro">Pro</SelectItem>
            <SelectItem value="enterprise">Enterprise</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v ?? "all")}>
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue placeholder="Estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los estados</SelectItem>
            <SelectItem value="active">Activa</SelectItem>
            <SelectItem value="inactive">Inactiva</SelectItem>
            <SelectItem value="suspended">Suspendida</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 && kitchens.length > 0 ? (
        <div className="border rounded-lg">
          <div className="text-center py-12 text-muted-foreground text-sm">
            Sin resultados para tu búsqueda.
          </div>
        </div>
      ) : (
        <div className="border rounded-lg">
          <KitchenTable kitchens={filtered} />
        </div>
      )}

      {filtered.length > 0 && (
        <p className="text-xs text-muted-foreground text-right">
          {filtered.length} de {kitchens.length} cocina
          {kitchens.length !== 1 ? "s" : ""}
        </p>
      )}
    </div>
  );
}
