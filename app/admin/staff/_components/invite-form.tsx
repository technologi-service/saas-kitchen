"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { inviteStaffMember, type StaffActionState } from "../actions";

interface InviteFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const initialState: StaffActionState = {};

export function InviteForm({ open, onOpenChange }: InviteFormProps) {
  const [state, formAction, pending] = useActionState(
    inviteStaffMember,
    initialState
  );

  useEffect(() => {
    if (state.success) {
      toast.success("Invitación enviada correctamente");
      onOpenChange(false);
    }
    if (state.error) {
      toast.error(state.error);
    }
  }, [state, onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Invitar miembro</DialogTitle>
        </DialogHeader>
        <form action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="invite-email">Email</Label>
            <Input
              id="invite-email"
              name="email"
              type="email"
              placeholder="correo@ejemplo.com"
              required
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <Label>Rol</Label>
            <Select name="role" defaultValue="staff">
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="staff">
                  Staff — Acceso al Kitchen Display (KDS)
                </SelectItem>
                <SelectItem value="delivery">
                  Delivery — Gestión de entregas
                </SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              La invitación expira en 7 días.
            </p>
          </div>

          <div className="flex gap-2 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Enviando…" : "Enviar invitación"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
