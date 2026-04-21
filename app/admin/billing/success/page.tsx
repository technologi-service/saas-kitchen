import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function BillingSuccessPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-green-100 mb-4">
        <CheckCircle2 className="h-8 w-8 text-green-600" />
      </div>
      <h1 className="text-2xl font-bold mb-2">¡Pago exitoso!</h1>
      <p className="text-muted-foreground mb-6 max-w-sm">
        Tu suscripción ha sido activada. Los cambios en tu plan se verán
        reflejados en unos momentos.
      </p>
      <Button render={<Link href="/admin/settings" />}>
        Ir a Configuración
      </Button>
    </div>
  );
}
