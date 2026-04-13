import { Skeleton } from "@/components/ui/skeleton";

export default function KitchensLoading() {
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-48" />
        </div>
        <Skeleton className="h-9 w-36" />
      </div>

      <div className="border rounded-lg overflow-hidden">
        <div className="p-4 border-b">
          <div className="grid grid-cols-6 gap-4">
            {["Nombre", "Slug", "Plan", "Estado", "Creada", "Acciones"].map(
              (col) => (
                <Skeleton key={col} className="h-4 w-full" />
              )
            )}
          </div>
        </div>
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="p-4 border-b last:border-0">
            <div className="grid grid-cols-6 gap-4">
              {Array.from({ length: 6 }).map((_, j) => (
                <Skeleton key={j} className="h-5 w-full" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
