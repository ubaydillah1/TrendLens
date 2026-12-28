import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-[#F4F4F5] flex">
      {/* Sidebar skeleton */}
      <aside className="hidden md:flex md:w-60 md:flex-col bg-white border-r border-[#E4E4E7] px-4 py-5 justify-between shrink-0">
        <div className="space-y-7">
          <div className="flex items-center gap-2.5 px-2">
            <Skeleton className="h-8 w-8 rounded-lg" />
            <Skeleton className="h-4 w-24" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-10 w-full rounded-[10px]" />
            <Skeleton className="h-10 w-full rounded-[10px]" />
            <Skeleton className="h-10 w-full rounded-[10px]" />
            <Skeleton className="h-10 w-full rounded-[10px]" />
          </div>
        </div>
        <Skeleton className="h-40 w-full rounded-2xl" />
      </aside>

      {/* Main skeleton */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="h-16 px-4 md:px-7 bg-white border-b border-[#E4E4E7] flex items-center justify-between gap-4">
          <Skeleton className="h-10 w-64 rounded-[10px]" />
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-10 w-10 rounded-lg" />
            <Skeleton className="h-10 w-32 rounded-lg hidden sm:block" />
            <Skeleton className="h-10 w-28 rounded-lg" />
          </div>
        </div>

        <div className="p-5 md:p-7 space-y-5 max-w-[1440px] w-full mx-auto">
          <div className="flex items-center justify-between">
            <Skeleton className="h-8 w-48" />
            <div className="flex items-center gap-2">
              <Skeleton className="h-10 w-36 rounded-lg" />
              <Skeleton className="h-10 w-28 rounded-lg" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-[#E4E4E7] p-5 flex items-center justify-between"
              >
                <div className="space-y-2">
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="h-8 w-14" />
                </div>
                <div className="flex flex-col items-end gap-2">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E4E4E7] p-6 h-80 flex flex-col justify-between">
              <div className="space-y-2">
                <Skeleton className="h-6 w-40" />
                <Skeleton className="h-3.5 w-64" />
              </div>
              <div className="h-44 flex items-end gap-6 pt-4">
                <Skeleton className="flex-1 h-28 rounded-t-xl" />
                <Skeleton className="flex-1 h-40 rounded-t-xl" />
                <Skeleton className="flex-1 h-20 rounded-t-xl" />
                <Skeleton className="flex-1 h-32 rounded-t-xl" />
              </div>
            </div>
            <div className="lg:col-span-4 bg-white rounded-2xl border border-[#E4E4E7] p-6 h-80 flex flex-col justify-between">
              <Skeleton className="h-5 w-36" />
              <div className="space-y-4">
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-20 w-full rounded-[10px]" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
