"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Camera, Plus, UserMinus, Clock, CheckCircle, XCircle, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { InviteForm } from "./invite-form";
import { removeStaffMember, updateStaffAvatar } from "../actions";
import type { UserRole } from "@/lib/supabase/types";

const ROLE_LABELS: Record<string, string> = {
  admin: "Admin",
  staff: "Staff",
  delivery: "Delivery",
};

const ROLE_BADGE_VARIANT: Record<string, "default" | "secondary" | "outline"> = {
  admin: "default",
  staff: "secondary",
  delivery: "outline",
};

interface Member {
  id: string;
  full_name: string | null;
  phone: string | null;
  role: UserRole;
  avatar_url: string | null;
  created_at: string;
}

interface Invitation {
  id: string;
  email: string;
  role: UserRole;
  expires_at: string;
  used_at: string | null;
  created_at: string;
}

interface StaffClientProps {
  members: Member[];
  invitations: Invitation[];
  currentUserId: string;
}

export function StaffClient({
  members,
  invitations,
  currentUserId,
}: StaffClientProps) {
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleAvatarUpload(memberId: string, file: File | undefined) {
    if (!file) return;
    startTransition(async () => {
      try {
        await updateStaffAvatar(memberId, file);
        toast.success("Avatar actualizado");
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Error al subir la imagen");
      }
    });
  }

  function handleRemove(id: string, name: string | null) {
    if (!confirm(`¿Remover a ${name ?? "este miembro"} de la cocina?`)) return;
    startTransition(async () => {
      try {
        await removeStaffMember(id);
        toast.success("Miembro removido");
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Error");
      }
    });
  }

  function getInvitationStatus(inv: Invitation) {
    if (inv.used_at) return "used";
    if (new Date(inv.expires_at) < new Date()) return "expired";
    return "pending";
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Staff</h1>
        <Button size="sm" onClick={() => setShowInviteForm(true)}>
          <Plus className="h-4 w-4 mr-1" />
          Invitar
        </Button>
      </div>

      {/* Miembros activos */}
      <div className="space-y-3 mb-8">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
          Miembros activos ({members.length})
        </h2>
        {members.length === 0 ? (
          <div className="text-center py-12 border border-dashed rounded-lg">
            <Users className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
            <p className="text-sm font-medium mb-1">Sin miembros en el equipo</p>
            <p className="text-xs text-muted-foreground mb-4">
              Invita a tu primer colaborador para gestionar la cocina juntos.
            </p>
            <Button size="sm" onClick={() => setShowInviteForm(true)}>
              <Plus className="h-4 w-4 mr-1" />
              Invitar primer miembro
            </Button>
          </div>
        ) : (
          <div className="grid gap-2">
            {members.map((member) => (
              <Card key={member.id}>
                <CardContent className="p-4 flex items-center gap-4">
                  <label className="relative h-10 w-10 rounded-full shrink-0 cursor-pointer group">
                    {member.avatar_url ? (
                      <img
                        src={member.avatar_url}
                        alt={member.full_name ?? "avatar"}
                        className="h-10 w-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center text-sm font-bold text-muted-foreground">
                        {member.full_name
                          ?.split(" ")
                          .map((w) => w[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase() ?? "?"}
                      </div>
                    )}
                    <div className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Camera className="h-4 w-4 text-white" />
                    </div>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      disabled={isPending}
                      onChange={(e) => handleAvatarUpload(member.id, e.target.files?.[0])}
                    />
                  </label>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium truncate">
                        {member.full_name ?? "Sin nombre"}
                      </span>
                      <Badge variant={ROLE_BADGE_VARIANT[member.role] ?? "outline"} className="text-[10px]">
                        {ROLE_LABELS[member.role] ?? member.role}
                      </Badge>
                      {member.id === currentUserId && (
                        <Badge variant="outline" className="text-[10px]">
                          Tú
                        </Badge>
                      )}
                    </div>
                    {member.phone && (
                      <p className="text-xs text-muted-foreground">{member.phone}</p>
                    )}
                  </div>
                  {member.id !== currentUserId && member.role !== "admin" && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => handleRemove(member.id, member.full_name)}
                      disabled={isPending}
                      title="Remover"
                    >
                      <UserMinus className="h-4 w-4" />
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Separator className="mb-8" />

      {/* Invitaciones */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
          Invitaciones recientes
        </h2>
        {invitations.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground border border-dashed rounded-lg">
            <p className="text-sm">No hay invitaciones.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {invitations.map((inv) => {
              const status = getInvitationStatus(inv);
              return (
                <div
                  key={inv.id}
                  className="flex items-center gap-3 p-3 rounded-lg border border-border"
                >
                  {status === "pending" && (
                    <Clock className="h-4 w-4 text-chart-5 shrink-0" />
                  )}
                  {status === "used" && (
                    <CheckCircle className="h-4 w-4 text-chart-4 shrink-0" />
                  )}
                  {status === "expired" && (
                    <XCircle className="h-4 w-4 text-destructive shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm truncate">{inv.email}</p>
                    <p className="text-xs text-muted-foreground">
                      {ROLE_LABELS[inv.role] ?? inv.role} ·{" "}
                      {new Date(inv.created_at).toLocaleDateString("es-MX", {
                        day: "2-digit",
                        month: "short",
                      })}
                    </p>
                  </div>
                  <Badge
                    variant={
                      status === "used"
                        ? "default"
                        : status === "expired"
                          ? "destructive"
                          : "outline"
                    }
                    className="text-[10px]"
                  >
                    {status === "used"
                      ? "Aceptada"
                      : status === "expired"
                        ? "Expirada"
                        : "Pendiente"}
                  </Badge>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Dialog de invitación */}
      <InviteForm
        open={showInviteForm}
        onOpenChange={setShowInviteForm}
      />
    </div>
  );
}
