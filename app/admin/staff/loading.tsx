import { Skeleton } from "@/components/ui/skeleton";

export default function StaffLoading() {
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-9 w-24" />
      </div>

      <Skeleton className="h-4 w-36 mb-3" />
      <div className="space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-lg" />
        ))}
      </div>
    </div>
  );
}
