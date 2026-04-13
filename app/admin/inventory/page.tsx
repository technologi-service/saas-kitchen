import { createClient } from "@/lib/supabase/server";
import { IngredientsClient } from "./_components/ingredients-client";

export default async function InventoryPage() {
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

  const { data: ingredients } = await supabase
    .from("ingredients")
    .select("*")
    .eq("kitchen_id", kitchenId)
    .order("name", { ascending: true });

  return <IngredientsClient ingredients={ingredients ?? []} kitchenId={kitchenId} />;
}
