import * as React from "react";
import { cn } from "@/lib/utils";

function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn(
        "text-xs font-semibold text-[#0D0D0F] leading-none block",
        className,
      )}
      {...props}
    />
  );
}

export { Label };
