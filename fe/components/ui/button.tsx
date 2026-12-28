import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D0D0F] focus-visible:ring-offset-2",
  {
    variants: {
      variant: {
        default: "bg-[#0D0D0F] text-white hover:bg-zinc-800",
        accent: "bg-[#F05223] text-white hover:bg-[#d9461a]",
        destructive: "bg-red-600 text-white hover:bg-red-700",
        outline:
          "border border-[#E4E4E7] bg-white text-[#0D0D0F] hover:bg-zinc-50 hover:border-zinc-300",
        secondary: "bg-[#F4F4F5] text-[#0D0D0F] hover:bg-zinc-200/80",
        ghost: "text-zinc-700 hover:bg-zinc-100 hover:text-[#0D0D0F]",
        link: "text-[#0D0D0F] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 px-3 text-xs",
        lg: "h-11 px-6",
        icon: "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant,
  size,
  type = "button",
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {
  return (
    <button
      type={type}
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
