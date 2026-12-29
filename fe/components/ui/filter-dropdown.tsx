"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface FilterDropdownOption {
  value: string;
  label: string;
  subtitle?: string;
  badge?: string;
}

interface FilterDropdownProps {
  value: string;
  onChange: (value: string) => void;
  options: FilterDropdownOption[];
  ariaLabel: string;
  className?: string;
}

export function FilterDropdown({
  value,
  onChange,
  options,
  ariaLabel,
  className,
}: FilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption =
    options.find((o) => o.value === value) ?? options[0] ?? null;

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="h-10 px-3.5 rounded-lg bg-card border border-border hover:border-zinc-300 dark:hover:border-zinc-600 text-xs font-medium text-foreground inline-flex items-center justify-between gap-2.5 min-w-[180px] transition-colors"
      >
        <span className="truncate flex items-center gap-2">
          <span className="truncate">{selectedOption?.label ?? "Select"}</span>
          {selectedOption?.badge && (
            <span className="px-1.5 py-0.5 rounded bg-[#F05223]/10 text-[#C2410C] dark:text-[#F05223] text-[10px] font-semibold shrink-0">
              {selectedOption.badge}
            </span>
          )}
        </span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 text-muted-foreground shrink-0 transition-transform duration-150",
            open && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className="absolute right-0 mt-1.5 w-72 max-w-[90vw] rounded-xl border border-border bg-popover shadow-md p-1.5 z-40 max-h-72 overflow-y-auto"
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  "w-full text-left px-3 py-2 rounded-lg flex items-start justify-between gap-2.5 transition-colors",
                  active
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold truncate">
                      {opt.label}
                    </span>
                    {opt.badge && (
                      <span className="px-1.5 py-0.5 rounded bg-[#F05223]/10 text-[#C2410C] dark:text-[#F05223] text-[10px] font-semibold shrink-0">
                        {opt.badge}
                      </span>
                    )}
                  </div>
                  {opt.subtitle && (
                    <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                      {opt.subtitle}
                    </p>
                  )}
                </div>
                {active && (
                  <Check
                    className="h-3.5 w-3.5 text-foreground shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
