import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";

interface Props {
  params: Promise<{ token: string }>;
}

export default async function InviteAcceptPage({ params }: Props) {
  const { token } = await params;
  const supabase = await createClient();
  const adminClient = createAdminClient();

  // 1. Verificar que el usuario esta autenticado (viene del link del email)
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/auth/login?redirectTo=/auth/invite/${token}`);
  }

  // 2. Buscar la invitacion por token (usamos admin client para bypassar RLS)
  const { data: invitation, error } = await adminClient
    .from("pending_invitations")
    .select("*")
    .eq("token", token)
    .single();

  if (error || !invitation) {
    return <InviteError message="Invitacion no encontrada o invalida." />;
  }

  // 3. Verificar que no este expirada ni usada
  if (invitation.used_at) {
    return <InviteError message="Esta invitacion ya fue utilizada." />;
  }

  if (new Date(invitation.expires_at) < new Date()) {
    return <InviteError message="Esta invitacion ha expirado. Solicita una nueva al administrador." />;
  }

  // 4. Verificar que el email del usuario coincide con la invitacion
  if (user.email !== invitation.email) {
    return (
      <InviteError message={`Esta invitacion es para ${invitation.email}. Inicia sesion con esa cuenta.`} />
    );
  }

  // 5. Actualizar el profile con kitchen_id y role
  const { error: profileError } = await adminClient
    .from("profiles")
    .update({
      kitchen_id: invitation.kitchen_id,
      role: invitation.role,
    })
    .eq("id", user.id);

  if (profileError) {
    return <InviteError message="Error al activar tu cuenta. Contacta a soporte." />;
  }

  // 6. Marcar invitacion como usada
  await adminClient
    .from("pending_invitations")
    .update({ used_at: new Date().toISOString() })
    .eq("id", invitation.id);

  // 7. Redirigir segun el rol
  if (invitation.role === "admin") {
    redirect("/admin/dashboard");
  } else if (invitation.role === "staff") {
    redirect("/kds");
  } else if (invitation.role === "delivery") {
    redirect("/delivery");
  } else {
    redirect("/");
  }
}

function InviteError({ message }: { message: string }) {
  return (
    <div className="space-y-4 text-center">
      <h1 className="text-2xl font-bold">Invitacion invalida</h1>
      <p className="text-foreground/60">{message}</p>
      <a href="/auth/login" className="text-sm underline">
        Volver al login
      </a>
    </div>
  );
}
