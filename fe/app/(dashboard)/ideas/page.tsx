import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ContentIdeasView } from "@/features/research";

export default function IdeasPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background p-6 space-y-5 max-w-[1440px] mx-auto">
          <Skeleton className="h-8 w-44" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Skeleton className="h-44 w-full rounded-2xl" />
            <Skeleton className="h-44 w-full rounded-2xl" />
          </div>
        </div>
      }
    >
      <ContentIdeasView />
    </Suspense>
  );
}
