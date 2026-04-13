import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/server";
import { StaffClient } from "./_components/staff-client";

export default async function StaffPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("kitchen_id")
    .eq("id", user.id)
    .single();

  if (!profile?.kitchen_id) return null;

  const kitchenId = profile.kitchen_id;

  // Fetch paralelo: staff activo + invitaciones pendientes
  const adminClient = createAdminClient();
  const [{ data: members }, { data: invitations }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, phone, role, avatar_url, created_at")
      .eq("kitchen_id", kitchenId)
      .order("role")
      .order("full_name"),
    adminClient
      .from("pending_invitations")
      .select("id, email, role, expires_at, used_at, created_at")
      .eq("kitchen_id", kitchenId)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  return (
    <StaffClient
      members={members ?? []}
      invitations={invitations ?? []}
      currentUserId={user.id}
    />
  );
}
