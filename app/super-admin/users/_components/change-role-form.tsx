"use client";

import { useActionState, useEffect } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { changeUserRole } from "../actions";
import type { ChangeRoleState } from "../actions";
import type { UserRole } from "@/lib/supabase/types";

const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  staff: "Staff",
  delivery: "Repartidor",
  customer: "Cliente",
};

interface Props {
  userId: string;
  currentRole: UserRole;
}

const initialState: ChangeRoleState = {};

export function ChangeRoleForm({ userId, currentRole }: Props) {
  const boundAction = changeUserRole.bind(null, userId);
  const [state, formAction, isPending] = useActionState(boundAction, initialState);

  useEffect(() => {
    if (state.success) toast.success("Rol actualizado.");
    if (state.error) toast.error(state.error);
  }, [state]);

  if (currentRole === "super_admin") {
    return (
      <span className="text-xs text-muted-foreground italic">Super Admin</span>
    );
  }

  return (
    <form action={formAction} className="flex items-center gap-2">
      <Select name="role" defaultValue={currentRole}>
        <SelectTrigger className="h-8 w-32 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="admin">{ROLE_LABELS.admin}</SelectItem>
          <SelectItem value="staff">{ROLE_LABELS.staff}</SelectItem>
          <SelectItem value="delivery">{ROLE_LABELS.delivery}</SelectItem>
          <SelectItem value="customer">{ROLE_LABELS.customer}</SelectItem>
        </SelectContent>
      </Select>
      <Button type="submit" size="sm" variant="outline" disabled={isPending}>
        {isPending ? "..." : "Guardar"}
      </Button>
    </form>
  );
}
