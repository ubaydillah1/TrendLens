import * as React from "react";
import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn("animate-pulse rounded-lg bg-zinc-200/70 dark:bg-zinc-800", className)}
      {...props}
    />
  );
}

export { Skeleton };
