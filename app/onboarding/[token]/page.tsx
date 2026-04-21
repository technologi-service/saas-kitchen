import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { OnboardingForm } from "./_components/onboarding-form";

interface OnboardingPageProps {
  params: Promise<{ token: string }>;
}

export default async function OnboardingPage({ params }: OnboardingPageProps) {
  const { token } = await params;

  const adminClient = createAdminClient();

  const { data: invitation } = await adminClient
    .from("pending_invitations")
    .select("email, expires_at, used_at")
    .eq("token", token)
    .single();

  if (
    !invitation ||
    invitation.used_at ||
    new Date(invitation.expires_at) < new Date()
  ) {
    redirect("/onboarding/expired");
  }

  return <OnboardingForm token={token} email={invitation.email} />;
}
