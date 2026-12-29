"use client";

import { useState } from "react";
import { CONTENT_CATEGORIES } from "../types/research.types";

interface CategoryBreakdownChartProps {
  categoryCounts: Map<string, number>;
  topCategoryName: string;
  totalIdeas: number;
  nicheLabel: string;
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
}

export function CategoryBreakdownChart({
  categoryCounts,
  topCategoryName,
  totalIdeas,
  nicheLabel,
  selectedCategory,
  onSelectCategory,
}: CategoryBreakdownChartProps) {
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);
  const maxBar = Math.max(1, ...Array.from(categoryCounts.values()));

  return (
    <div className="bg-card rounded-2xl border border-border p-5 md:p-6 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground font-mono tabular-nums">
            {totalIdeas} content ideas
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Bucket distribution for {nicheLabel}
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-foreground" />
            Core
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#F05223]" />
            Dominant
          </span>
        </div>
      </div>

      <div className="mt-6 h-52 flex items-end gap-4 sm:gap-6 pt-8 border-b border-border pb-3">
        {CONTENT_CATEGORIES.map((cat) => {
          const count = categoryCounts.get(cat) ?? 0;
          const heightPct = Math.max(12, Math.round((count / maxBar) * 100));
          const isTop = cat === topCategoryName && count > 0;
          const isActive = selectedCategory === cat;
          const isHovered = hoveredCat === cat;

          return (
            <button
              key={cat}
              type="button"
              onMouseEnter={() => setHoveredCat(cat)}
              onMouseLeave={() => setHoveredCat(null)}
              onFocus={() => setHoveredCat(cat)}
              onBlur={() => setHoveredCat(null)}
              onClick={() =>
                onSelectCategory(selectedCategory === cat ? "All" : cat)
              }
              aria-label={`Filter by ${cat}: ${count} ideas`}
              className="flex-1 flex flex-col items-center gap-2 h-full justify-end relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
            >
              {isHovered && (
                <div className="absolute -top-2 bg-popover border border-border rounded-[10px] px-2.5 py-1.5 text-xs shadow-sm z-10 whitespace-nowrap pointer-events-none">
                  <p className="font-semibold text-foreground">{cat}</p>
                  <p className="text-muted-foreground font-mono tabular-nums">
                    {count} ideas
                  </p>
                </div>
              )}
              <div className="w-full max-w-[72px] h-full flex items-end">
                <div
                  style={{ height: `${heightPct}%` }}
                  className={`w-full rounded-t-xl transition-all duration-150 ${
                    isTop
                      ? "bg-hatch-orange"
                      : count > 0
                        ? "bg-hatch-dark"
                        : "bg-zinc-200/80 dark:bg-zinc-800"
                  } ${isActive ? "ring-2 ring-ring ring-offset-2 ring-offset-card" : ""}`}
                />
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-4 gap-2 pt-2.5 text-center">
        {CONTENT_CATEGORIES.map((cat) => (
          <span
            key={cat}
            className="text-xs font-medium text-muted-foreground truncate px-1"
          >
            {cat.split(" / ")[0]}
          </span>
        ))}
      </div>
    </div>
  );
}

interface CategoryMixArcProps {
  totalIdeas: number;
  hotTakeShare: number;
  utilityShare: number;
  otherShare: number;
}

export function CategoryMixArc({
  totalIdeas,
  hotTakeShare,
  utilityShare,
  otherShare,
}: CategoryMixArcProps) {
  return (
    <div className="bg-card rounded-2xl border border-border p-5 md:p-6 flex flex-col justify-between">
      <div>
        <h2 className="text-sm font-semibold text-foreground">Category mix</h2>
        <p className="text-xs text-muted-foreground">Latest synthesis breakdown</p>
      </div>

      <div className="my-4 flex flex-col items-center">
        <svg
          viewBox="0 0 200 115"
          className="w-48 h-28 overflow-visible"
          role="img"
          aria-label={`Category mix: ${hotTakeShare}% Hot Takes, ${utilityShare}% Utility Hacks, ${otherShare}% Other`}
        >
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            className="stroke-border"
            strokeWidth="22"
            strokeLinecap="butt"
          />
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="#F05223"
            strokeWidth="22"
            strokeDasharray={`${(hotTakeShare / 100) * 251.2} 251.2`}
          />
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            className="stroke-foreground"
            strokeWidth="22"
            strokeDasharray={`${(utilityShare / 100) * 251.2} 251.2`}
            strokeDashoffset={`${-((hotTakeShare / 100) * 251.2)}`}
          />
          <text
            x="100"
            y="88"
            textAnchor="middle"
            className="fill-foreground text-[24px] font-semibold font-mono"
          >
            {totalIdeas > 0 ? `${hotTakeShare}%` : "0%"}
          </text>
          <text
            x="100"
            y="106"
            textAnchor="middle"
            className="fill-muted-foreground text-[10px]"
          >
            Hot takes &amp; debates
          </text>
        </svg>
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-border font-mono tabular-nums">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-[#F05223]" />
          Hot {hotTakeShare}%
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-foreground" />
          Utility {utilityShare}%
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-zinc-300 dark:bg-zinc-600" />
          Other {otherShare}%
        </span>
      </div>
    </div>
  );
}
