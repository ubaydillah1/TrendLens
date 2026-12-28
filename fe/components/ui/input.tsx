import * as React from "react";
import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex h-11 w-full rounded-[10px] border border-[#E4E4E7] bg-[#F4F4F5] px-3.5 py-2 text-sm text-[#0D0D0F] placeholder:text-zinc-500 transition-colors focus:border-[#0D0D0F] focus:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D0D0F]/20 disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
