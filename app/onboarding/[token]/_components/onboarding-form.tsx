"use client";

import { useActionState, useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { completeOnboarding } from "../actions";
import type { OnboardingState } from "../actions";
import {
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  Upload,
  User,
} from "lucide-react";

interface OnboardingFormProps {
  token: string;
  email: string;
}

const initialState: OnboardingState = {};

// ─── Password strength helpers ─────────────────────────────────────────────────

function checkPassword(pw: string) {
  return {
    length: pw.length >= 8,
    number: /[0-9]/.test(pw),
    special: /[@$!%*?&]/.test(pw),
  };
}

function allValid(checks: ReturnType<typeof checkPassword>) {
  return checks.length && checks.number && checks.special;
}

// ─── Step indicator ────────────────────────────────────────────────────────────

function StepIndicator({ current }: { current: 1 | 2 }) {
  const steps = [
    { n: 1, label: "Datos personales" },
    { n: 2, label: "Perfil y preferencias" },
  ] as const;

  return (
    <div className="flex items-center gap-0 mb-8">
      {steps.map((step, i) => (
        <div key={step.n} className="flex items-center flex-1 last:flex-none">
          <div className="flex flex-col items-center gap-1">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                step.n < current
                  ? "bg-primary text-primary-foreground"
                  : step.n === current
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
              }`}
            >
              {step.n < current ? <CheckCircle2 className="h-4 w-4" /> : step.n}
            </div>
            <span
              className={`text-xs whitespace-nowrap ${
                step.n === current
                  ? "text-foreground font-medium"
                  : "text-muted-foreground"
              }`}
            >
              {step.label}
            </span>
          </div>
          {i < steps.length - 1 && (
            <div
              className={`h-px flex-1 mx-2 mb-5 transition-colors ${
                step.n < current ? "bg-primary" : "bg-border"
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Main component ────────────────────────────────────────────────────────────

export function OnboardingForm({ token, email }: OnboardingFormProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [state, formAction, isPending] = useActionState(
    completeOnboarding,
    initialState
  );

  // Step 1 fields
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Step 2 fields
  const [title, setTitle] = useState("");
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const avatarRef = useRef<HTMLInputElement>(null);

  const pwChecks = checkPassword(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;
  const step1Valid =
    fullName.trim().length > 0 &&
    allValid(pwChecks) &&
    passwordsMatch &&
    termsAccepted;

  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setAvatarPreview(reader.result as string);
    reader.readAsDataURL(file);
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8 space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">
            Configura tu cuenta
          </h1>
          <p className="text-muted-foreground text-sm">
            Bienvenido a la plataforma.{" "}
            <span className="font-medium text-foreground">{email}</span>
          </p>
        </div>

        <StepIndicator current={step} />

        <div className="rounded-xl border bg-card shadow-sm p-6">
          <form action={formAction} className="space-y-5">
            {/* Hidden fields always submitted */}
            <input type="hidden" name="token" value={token} />
            <input type="hidden" name="email" value={email} />
            <input type="hidden" name="full_name" value={fullName} />
            <input type="hidden" name="phone" value={phone} />
            <input type="hidden" name="password" value={password} />
            <input
              type="hidden"
              name="confirm_password"
              value={confirmPassword}
            />
            <input type="hidden" name="title" value={title} />
            <input
              type="hidden"
              name="terms"
              value={termsAccepted ? "on" : "off"}
            />

            {/* ── STEP 1 ── */}
            {step === 1 && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="full_name_input">Nombre completo *</Label>
                  <Input
                    id="full_name_input"
                    placeholder="Juan García"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="phone_input">Teléfono</Label>
                  <Input
                    id="phone_input"
                    placeholder="+52 55 1234 5678"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    type="tel"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="password_input">Contraseña *</Label>
                  <div className="relative">
                    <Input
                      id="password_input"
                      type={showPassword ? "text" : "password"}
                      placeholder="Mínimo 8 caracteres"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute inset-y-0 right-3 flex items-center text-muted-foreground hover:text-foreground"
                      tabIndex={-1}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  {/* Password strength indicator */}
                  {password.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {[
                        { key: "length", label: "Mínimo 8 caracteres" },
                        { key: "number", label: "Al menos un número" },
                        {
                          key: "special",
                          label: "Al menos un carácter especial (@$!%*?&)",
                        },
                      ].map(({ key, label }) => {
                        const ok = pwChecks[key as keyof typeof pwChecks];
                        return (
                          <li
                            key={key}
                            className={`flex items-center gap-2 text-xs transition-colors ${
                              ok ? "text-green-600" : "text-muted-foreground"
                            }`}
                          >
                            {ok ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            ) : (
                              <Circle className="h-3.5 w-3.5 shrink-0" />
                            )}
                            {label}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="confirm_password_input">
                    Confirmar contraseña *
                  </Label>
                  <div className="relative">
                    <Input
                      id="confirm_password_input"
                      type={showConfirm ? "text" : "password"}
                      placeholder="Repite tu contraseña"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((v) => !v)}
                      className="absolute inset-y-0 right-3 flex items-center text-muted-foreground hover:text-foreground"
                      tabIndex={-1}
                    >
                      {showConfirm ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {confirmPassword.length > 0 && (
                    <p
                      className={`text-xs flex items-center gap-1.5 ${
                        passwordsMatch ? "text-green-600" : "text-destructive"
                      }`}
                    >
                      {passwordsMatch ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" /> Las
                          contraseñas coinciden
                        </>
                      ) : (
                        <>
                          <Circle className="h-3.5 w-3.5" /> Las contraseñas no
                          coinciden
                        </>
                      )}
                    </p>
                  )}
                </div>

                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-border"
                  />
                  <span className="text-sm text-muted-foreground leading-snug">
                    Acepto los{" "}
                    <a
                      href="#"
                      className="text-primary underline underline-offset-2"
                    >
                      Términos y Condiciones
                    </a>{" "}
                    y la{" "}
                    <a
                      href="#"
                      className="text-primary underline underline-offset-2"
                    >
                      Política de Privacidad
                    </a>
                  </span>
                </label>

                <Button
                  type="button"
                  className="w-full"
                  disabled={!step1Valid}
                  onClick={() => setStep(2)}
                >
                  Siguiente
                </Button>
              </>
            )}

            {/* ── STEP 2 ── */}
            {step === 2 && (
              <>
                {/* Avatar upload */}
                <div className="space-y-2">
                  <Label>Foto de perfil (opcional)</Label>
                  <div className="flex items-center gap-4">
                    <div className="h-16 w-16 rounded-full overflow-hidden bg-muted flex items-center justify-center shrink-0">
                      {avatarPreview ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={avatarPreview}
                          alt="Avatar preview"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <User className="h-7 w-7 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1">
                      <input
                        ref={avatarRef}
                        type="file"
                        name="avatar"
                        accept="image/*"
                        className="hidden"
                        onChange={handleAvatarChange}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => avatarRef.current?.click()}
                        className="gap-2"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {avatarPreview ? "Cambiar foto" : "Subir foto"}
                      </Button>
                      <p className="text-xs text-muted-foreground mt-1">
                        PNG, JPG o WEBP. Máximo 2 MB.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="title_select">Tu rol en la cocina *</Label>
                  <Select
                    value={title}
                    onValueChange={(v) => setTitle(v ?? "")}
                    name="title_display"
                  >
                    <SelectTrigger id="title_select">
                      <SelectValue placeholder="Selecciona tu rol" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Propietario">Propietario</SelectItem>
                      <SelectItem value="Gerente Operativo">
                        Gerente Operativo
                      </SelectItem>
                      <SelectItem value="Chef Ejecutivo">
                        Chef Ejecutivo
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {state.error && (
                  <p className="text-sm text-destructive rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2">
                    {state.error}
                  </p>
                )}

                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => setStep(1)}
                    disabled={isPending}
                  >
                    Atrás
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1"
                    disabled={isPending || !title}
                  >
                    {isPending ? "Configurando..." : "Finalizar configuración"}
                  </Button>
                </div>
              </>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
