import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AlertCircle } from "lucide-react";

export default function OnboardingExpiredPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md text-center space-y-6">
        <div className="flex justify-center">
          <div className="rounded-full bg-destructive/10 p-4">
            <AlertCircle className="h-10 w-10 text-destructive" />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">
            Enlace no válido
          </h1>
          <p className="text-muted-foreground">
            Este enlace de configuración ha expirado, ya fue utilizado o no es
            válido. Los enlaces de invitación tienen una vigencia de 48 horas.
          </p>
        </div>

        <p className="text-sm text-muted-foreground">
          Solicita a tu administrador que genere un nuevo enlace de invitación
          para tu cuenta.
        </p>

        <Button render={<Link href="/auth/login" />} variant="outline">
          Ir al inicio de sesión
        </Button>
      </div>
    </div>
  );
}
