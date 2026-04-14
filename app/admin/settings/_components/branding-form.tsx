"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ImagePlus, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { updateKitchenBranding, type BrandingActionState } from "../actions";
import type { Database } from "@/lib/supabase/types";

type Kitchen = Database["public"]["Tables"]["kitchens"]["Row"];

const DAYS = [
  { key: "monday",    label: "Lunes"     },
  { key: "tuesday",   label: "Martes"    },
  { key: "wednesday", label: "Miércoles" },
  { key: "thursday",  label: "Jueves"    },
  { key: "friday",    label: "Viernes"   },
  { key: "saturday",  label: "Sábado"    },
  { key: "sunday",    label: "Domingo"   },
];

type DaySchedule = { open: string; close: string; closed: boolean };

function defaultSchedule(kitchen: Kitchen): Record<string, DaySchedule> {
  if (kitchen.business_hours) return kitchen.business_hours as Record<string, DaySchedule>;
  return Object.fromEntries(
    DAYS.map(({ key }) => [key, { open: "09:00", close: "22:00", closed: false }])
  );
}

const initialState: BrandingActionState = {};

interface BrandingFormProps {
  kitchen: Kitchen;
}

export function BrandingForm({ kitchen }: BrandingFormProps) {
  const [state, formAction, pending] = useActionState(updateKitchenBranding, initialState);

  const [logoPreview, setLogoPreview] = useState<string | null>(kitchen.logo_url ?? null);
  const [schedule, setSchedule] = useState<Record<string, DaySchedule>>(() => defaultSchedule(kitchen));
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.success) toast.success("Branding actualizado");
    if (state.error) toast.error(state.error);
  }, [state]);

  function updateDay(key: string, patch: Partial<DaySchedule>) {
    setSchedule((prev) => ({ ...prev, [key]: { ...prev[key], ...patch } }));
  }

  return (
    <form action={formAction} className="space-y-6">
      {/* Logo */}
      <div className="space-y-2">
        <Label>Logo de la cocina</Label>
        <div className="flex items-center gap-4">
          <div
            className="relative h-20 w-20 rounded-full border overflow-hidden bg-muted cursor-pointer group shrink-0"
            onClick={() => fileInputRef.current?.click()}
          >
            {logoPreview ? (
              <>
                <img src={logoPreview} alt="logo" className="w-full h-full object-cover" />
                <div className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <ImagePlus className="h-5 w-5 text-white" />
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full gap-1 text-muted-foreground group-hover:text-foreground transition-colors">
                <ImagePlus className="h-6 w-6" />
              </div>
            )}
          </div>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">
              Imagen circular. Recomendado: 256×256 px, PNG o WebP.
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                {logoPreview ? "Cambiar" : "Subir logo"}
              </Button>
              {logoPreview && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-destructive"
                  onClick={() => {
                    setLogoPreview(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                >
                  <X className="h-3.5 w-3.5 mr-1" />
                  Quitar
                </Button>
              )}
            </div>
          </div>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          name="logo"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) setLogoPreview(URL.createObjectURL(f));
          }}
        />
        {kitchen.logo_url && logoPreview === kitchen.logo_url && (
          <input type="hidden" name="existing_logo_url" value={kitchen.logo_url} />
        )}
        {!logoPreview && kitchen.logo_url && (
          <input type="hidden" name="remove_logo" value="true" />
        )}
      </div>

      {/* Colores */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="primary_color">Color primario</Label>
          <div className="flex items-center gap-2">
            <input
              id="primary_color"
              name="primary_color"
              type="color"
              defaultValue={kitchen.primary_color ?? "#000000"}
              className="h-9 w-14 cursor-pointer rounded-md border border-input p-0.5 bg-background"
            />
            <span className="text-xs text-muted-foreground">Botones, acentos</span>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="secondary_color">Color secundario</Label>
          <div className="flex items-center gap-2">
            <input
              id="secondary_color"
              name="secondary_color"
              type="color"
              defaultValue={kitchen.secondary_color ?? "#ffffff"}
              className="h-9 w-14 cursor-pointer rounded-md border border-input p-0.5 bg-background"
            />
            <span className="text-xs text-muted-foreground">Fondos, contraste</span>
          </div>
        </div>
      </div>

      {/* Descripción / Slogan */}
      <div className="space-y-2">
        <Label htmlFor="description">Descripción / Slogan</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={kitchen.description ?? ""}
          placeholder="Ej: Sabores auténticos de la cocina tradicional..."
          maxLength={200}
          rows={2}
        />
        <p className="text-xs text-muted-foreground">Máx. 200 caracteres. Aparece en tu menú público.</p>
      </div>

      {/* Horarios */}
      <div className="space-y-3">
        <Label>Horarios de atención</Label>
        <div className="space-y-2 rounded-md border p-3">
          {DAYS.map(({ key, label }) => {
            const day = schedule[key] ?? { open: "09:00", close: "22:00", closed: false };
            return (
              <div key={key} className="flex items-center gap-3">
                <div className="w-24 shrink-0">
                  <span className="text-sm">{label}</span>
                </div>
                <button
                  type="button"
                  onClick={() => updateDay(key, { closed: !day.closed })}
                  className={`shrink-0 text-xs px-2 py-1 rounded-full border transition-colors ${
                    day.closed
                      ? "bg-muted text-muted-foreground border-border"
                      : "bg-primary/10 text-primary border-primary/30"
                  }`}
                >
                  {day.closed ? "Cerrado" : "Abierto"}
                </button>
                {!day.closed && (
                  <div className="flex items-center gap-1.5 flex-1">
                    <Input
                      type="time"
                      value={day.open}
                      onChange={(e) => updateDay(key, { open: e.target.value })}
                      className="h-7 text-xs w-28"
                    />
                    <span className="text-muted-foreground text-xs">→</span>
                    <Input
                      type="time"
                      value={day.close}
                      onChange={(e) => updateDay(key, { close: e.target.value })}
                      className="h-7 text-xs w-28"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <input type="hidden" name="business_hours" value={JSON.stringify(schedule)} />
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : "Guardar branding"}
        </Button>
      </div>
    </form>
  );
}
