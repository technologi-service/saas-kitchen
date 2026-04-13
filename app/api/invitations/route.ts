import { NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import type { UserRole } from "@/lib/supabase/types";

const ALLOWED_STAFF_ROLES: UserRole[] = ["staff", "delivery"];

export async function POST(request: Request) {
  const supabase = await createClient();
  const adminClient = createAdminClient();

  // Verificar que el usuario esta autenticado y es admin
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, kitchen_id")
    .eq("id", user.id)
    .single<{ role: UserRole; kitchen_id: string | null }>();

  if (!profile || profile.role !== "admin" || !profile.kitchen_id) {
    return NextResponse.json({ error: "Solo admins pueden invitar staff" }, { status: 403 });
  }

  const body = await request.json();
  const { email, role } = body as { email: string; role: UserRole };

  if (!email || !role || !ALLOWED_STAFF_ROLES.includes(role)) {
    return NextResponse.json(
      { error: "Email y role valido son requeridos (staff o delivery)" },
      { status: 400 }
    );
  }

  // 1. Insertar en pending_invitations via admin client (bypasa RLS para verificar)
  const { data: invitation, error: invitationError } = await adminClient
    .from("pending_invitations")
    .insert({
      kitchen_id: profile.kitchen_id,
      role,
      email,
      invited_by: user.id,
    })
    .select("token")
    .single();

  if (invitationError || !invitation) {
    return NextResponse.json(
      { error: "Error creando la invitacion" },
      { status: 500 }
    );
  }

  // 2. Enviar invitacion via Supabase Auth
  const redirectTo = `${process.env.NEXT_PUBLIC_APP_URL}/auth/invite/${invitation.token}`;

  const { error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(
    email,
    { redirectTo }
  );

  if (inviteError) {
    // Limpiar la invitation si el email fallo
    await adminClient
      .from("pending_invitations")
      .delete()
      .eq("token", invitation.token);

    return NextResponse.json(
      { error: "Error enviando el email de invitacion" },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
