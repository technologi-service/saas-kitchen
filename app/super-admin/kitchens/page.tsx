import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { assertSuperAdmin } from "../actions";
import { KitchensClient } from "./_components/kitchens-client";
import { CreateKitchenDialog } from "./_components/kitchen-form";

export default async function KitchensPage() {
  try {
    await assertSuperAdmin();
  } catch {
    redirect("/auth/login");
  }

  const adminClient = createAdminClient();

  const { data: kitchens } = await adminClient
    .from("kitchens")
    .select("id, name, slug, plan, status, created_at")
    .order("created_at", { ascending: false });

  const allKitchens = kitchens ?? [];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Cocinas</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {allKitchens.length} cocina{allKitchens.length !== 1 ? "s" : ""}{" "}
            registrada{allKitchens.length !== 1 ? "s" : ""}
          </p>
        </div>
        <CreateKitchenDialog />
      </div>

      <KitchensClient kitchens={allKitchens} />
    </div>
  );
}
