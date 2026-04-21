"use server";

import { redirect } from "next/navigation";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { uploadFileToStorage } from "@/lib/supabase/storage";

export type OnboardingState = {
  error?: string;
};

const PASSWORD_REGEX = /^(?=.*[0-9])(?=.*[@$!%*?&]).{8,}$/;

export async function completeOnboarding(
  _prev: OnboardingState,
  formData: FormData
): Promise<OnboardingState> {
  const adminClient = createAdminClient();
  const token = (formData.get("token") as string)?.trim();
  const email = (formData.get("email") as string)?.trim();

  if (!token || !email) {
    return { error: "Solicitud inválida." };
  }

  // Validate token
  const { data: invitation } = await adminClient
    .from("pending_invitations")
    .select("id, email, kitchen_id, role, expires_at, used_at")
    .eq("token", token)
    .single();

  if (
    !invitation ||
    invitation.used_at ||
    new Date(invitation.expires_at) < new Date()
  ) {
    return { error: "Este enlace ya no es válido o ha expirado." };
  }

  if (invitation.email !== email) {
    return { error: "Este enlace no corresponde a tu correo." };
  }

  // Validate form fields
  const fullName = (formData.get("full_name") as string)?.trim();
  const phone = (formData.get("phone") as string)?.trim();
  const password = formData.get("password") as string;
  const confirmPassword = formData.get("confirm_password") as string;
  const title = (formData.get("title") as string)?.trim() || null;
  const termsAccepted = formData.get("terms") === "on";

  if (!fullName) return { error: "El nombre completo es requerido." };
  if (!termsAccepted)
    return { error: "Debes aceptar los términos y condiciones." };

  if (!PASSWORD_REGEX.test(password)) {
    return {
      error:
        "La contraseña debe tener mínimo 8 caracteres, un número y un carácter especial (@$!%*?&).",
    };
  }

  if (password !== confirmPassword) {
    return { error: "Las contraseñas no coinciden." };
  }

  // The user was authenticated via the invite magic link through /auth/callback
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error:
        "Tu sesión ha expirado. Solicita una nueva invitación al administrador.",
    };
  }

  if (user.email !== invitation.email) {
    return { error: "Este enlace no corresponde a tu correo." };
  }

  // Set the password for the invited user
  const { error: passwordError } = await supabase.auth.updateUser({
    password,
    data: { full_name: fullName, title },
  });

  if (passwordError) {
    return { error: "Error al establecer la contraseña. Intenta de nuevo." };
  }

  // Handle optional avatar upload
  let avatarUrl: string | null = null;
  const avatarFile = formData.get("avatar");
  if (avatarFile instanceof File && avatarFile.size > 0) {
    try {
      const ext = avatarFile.name.split(".").pop() ?? "jpg";
      avatarUrl = await uploadFileToStorage(
        "avatars",
        `${user.id}/avatar.${ext}`,
        avatarFile
      );
    } catch {
      // Avatar is optional — don't block the flow
    }
  }

  // Update profile with kitchen assignment and role from invitation
  await adminClient
    .from("profiles")
    .update({
      full_name: fullName,
      phone: phone || null,
      avatar_url: avatarUrl,
      kitchen_id: invitation.kitchen_id,
      role: invitation.role,
    })
    .eq("id", user.id);

  // Mark invitation as used
  await adminClient
    .from("pending_invitations")
    .update({ used_at: new Date().toISOString() })
    .eq("id", invitation.id);

  // Redirect based on role
  if (invitation.role === "staff") {
    redirect("/kds");
  } else if (invitation.role === "delivery") {
    redirect("/delivery");
  } else if (invitation.role === "admin") {
    redirect("/admin/dashboard");
  } else {
    redirect("/");
  }
}
