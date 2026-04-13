import { createClient } from "@/lib/supabase/server";
import { MenuClient } from "./_components/menu-client";

export default async function MenuPage() {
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

  // Fetch paralelo (async-parallel)
  const [{ data: categories }, { data: products }, { data: ingredients }, { data: recipes }] = await Promise.all([
    supabase
      .from("categories")
      .select("*")
      .eq("kitchen_id", profile.kitchen_id)
      .order("position", { ascending: true }),
    supabase
      .from("products")
      .select("*")
      .eq("kitchen_id", profile.kitchen_id)
      .order("position", { ascending: true }),
    supabase
      .from("ingredients")
      .select("*")
      .eq("kitchen_id", profile.kitchen_id)
      .order("name", { ascending: true }),
    supabase
      .from("recipes")
      .select("*"),
  ]);

  return (
    <MenuClient
      categories={categories ?? []}
      products={products ?? []}
      ingredients={ingredients ?? []}
      recipes={recipes ?? []}
    />
  );
}
