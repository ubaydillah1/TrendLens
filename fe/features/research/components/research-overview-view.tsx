"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  Clock,
  FileText,
  Flame,
  History,
  Layers,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useDashboardSearch } from "@/components/common/app-shell";
import { EmptyState, ErrorState } from "@/components/common/state-blocks";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSettings } from "@/features/settings";
import { ApiError } from "@/lib/api";
import {
  useLatestReport,
  useReportHistory,
} from "../queries/use-research";
import { CONTENT_CATEGORIES, type ContentIdea } from "../types/research.types";
import { IdeaDetailDrawer } from "./idea-detail-drawer";
import { CategoryBreakdownChart, CategoryMixArc } from "./overview-charts";
import { TriggerResearchModal } from "./trigger-research-modal";

export function ResearchOverviewView() {
  const router = useRouter();
  const {
    data: latestReport,
    isPending: reportPending,
    error: reportError,
    refetch: refetchLatest,
  } = useLatestReport();
  const { data: history } = useReportHistory(25, 0);
  const { data: settings } = useSettings();

  const { searchQuery, setSearchQuery } = useDashboardSearch();
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedIdea, setSelectedIdea] = useState<ContentIdea | null>(null);
  const [triggerOpen, setTriggerOpen] = useState(false);

  const isNoReportYet =
    reportError instanceof ApiError && reportError.status === 404;

  const ideas = useMemo(() => latestReport?.ideas ?? [], [latestReport]);

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of CONTENT_CATEGORIES) map.set(c, 0);
    for (const idea of ideas) {
      map.set(idea.category, (map.get(idea.category) ?? 0) + 1);
    }
    return map;
  }, [ideas]);

  const topCategory = useMemo(() => {
    let best: string = CONTENT_CATEGORIES[0];
    let max = -1;
    for (const [cat, count] of categoryCounts.entries()) {
      if (count > max) {
        max = count;
        best = cat;
      }
    }
    return { name: best, count: Math.max(0, max) };
  }, [categoryCounts]);

  const filteredIdeas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ideas.filter((idea) => {
      const catMatch =
        selectedCategory === "All" || idea.category === selectedCategory;
      const qMatch =
        !q ||
        idea.topic_title.toLowerCase().includes(q) ||
        idea.source_technical_topic.toLowerCase().includes(q) ||
        idea.category.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [ideas, selectedCategory, searchQuery]);

  const totalIdeas = ideas.length;
  const hotTakeShare =
    totalIdeas > 0
      ? Math.round(
        ((categoryCounts.get("Debate / Hot Take") ?? 0) / totalIdeas) * 100,
      )
      : 0;
  const utilityShare =
    totalIdeas > 0
      ? Math.round(
        ((categoryCounts.get("Utility Hack") ?? 0) / totalIdeas) * 100,
      )
      : 0;
  const otherShare = totalIdeas > 0 ? Math.max(0, 100 - hotTakeShare - utilityShare) : 0;

  const formattedDate = latestReport?.date
    ? latestReport.date.slice(0, 10)
    : "No report yet";

  return (
    <>
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-[#0D0D0F]">
            Research overview
          </h1>
          <div className="flex items-center gap-2 flex-wrap">
            <label htmlFor="overview-category-filter" className="sr-only">
              Filter by category
            </label>
            <select
              id="overview-category-filter"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="h-10 px-3.5 rounded-lg bg-white border border-[#E4E4E7] text-xs font-medium text-[#0D0D0F] focus:border-[#0D0D0F] outline-none"
            >
              <option value="All">All categories</option>
              {CONTENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <div className="h-10 px-3.5 rounded-lg bg-white border border-[#E4E4E7] text-xs font-mono font-medium text-zinc-700 flex items-center">
              {formattedDate}
            </div>
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 flex items-center justify-between">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-zinc-600">
                Synthesized ideas
              </p>
              {reportPending ? (
                <Skeleton className="h-8 w-12 mt-1" />
              ) : (
                <p className="text-[28px] font-semibold tracking-tight font-mono tabular-nums text-[#0D0D0F]">
                  {totalIdeas}
                </p>
              )}
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="h-10 w-10 rounded-full bg-[#0D0D0F] text-white flex items-center justify-center">
                <FileText className="h-4 w-4" aria-hidden="true" />
              </div>
              <span className="text-[11px] font-medium text-zinc-600">
                Latest batch
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 flex items-center justify-between">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-zinc-600">
                Saved reports
              </p>
              <p className="text-[28px] font-semibold tracking-tight font-mono tabular-nums text-[#0D0D0F]">
                {history?.length ?? 0}
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="h-10 w-10 rounded-full bg-[#0D0D0F] text-white flex items-center justify-center">
                <History className="h-4 w-4" aria-hidden="true" />
              </div>
              <span className="text-[11px] font-medium text-zinc-600">
                In Postgres
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 flex items-center justify-between">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-zinc-600">
                Dominant bucket
              </p>
              {reportPending ? (
                <Skeleton className="h-8 w-12 mt-1" />
              ) : (
                <p className="text-[28px] font-semibold tracking-tight font-mono tabular-nums text-[#0D0D0F]">
                  {topCategory.count}
                </p>
              )}
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="h-10 w-10 rounded-full bg-[#F05223] text-white flex items-center justify-center">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              </div>
              {reportPending ? (
                <Skeleton className="h-3.5 w-20" />
              ) : (
                <span className="text-[11px] font-semibold text-[#C2410C] truncate max-w-[130px]">
                  {totalIdeas > 0 ? topCategory.name : "None yet"}
                </span>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 flex items-center justify-between">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-zinc-600">
                Daily schedule
              </p>
              <p className="text-[28px] font-semibold tracking-tight font-mono tabular-nums text-[#0D0D0F]">
                {settings
                  ? `${String(settings.schedule_hour).padStart(2, "0")}:00`
                  : "Unset"}
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="h-10 w-10 rounded-full bg-[#0D0D0F] text-white flex items-center justify-center">
                <Clock className="h-4 w-4" aria-hidden="true" />
              </div>
              <span className="text-[11px] font-medium text-zinc-600">
                Target hour
              </span>
            </div>
          </div>
        </div>

        {/* Middle Row: Bar Chart + Creator Positioning */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8">
            {reportPending ? (
              <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 md:p-6 flex flex-col justify-between h-full">
                <div className="space-y-2">
                  <Skeleton className="h-6 w-40" />
                  <Skeleton className="h-3.5 w-64" />
                </div>
                <div className="mt-6 h-52 flex items-end gap-4 sm:gap-6 pt-8 border-b border-zinc-100 pb-3">
                  <Skeleton className="flex-1 max-w-[72px] mx-auto h-28 rounded-t-xl" />
                  <Skeleton className="flex-1 max-w-[72px] mx-auto h-40 rounded-t-xl" />
                  <Skeleton className="flex-1 max-w-[72px] mx-auto h-20 rounded-t-xl" />
                  <Skeleton className="flex-1 max-w-[72px] mx-auto h-32 rounded-t-xl" />
                </div>
                <div className="grid grid-cols-4 gap-2 pt-2.5">
                  <Skeleton className="h-3 w-16 mx-auto" />
                  <Skeleton className="h-3 w-16 mx-auto" />
                  <Skeleton className="h-3 w-16 mx-auto" />
                  <Skeleton className="h-3 w-16 mx-auto" />
                </div>
              </div>
            ) : (
              <CategoryBreakdownChart
                categoryCounts={categoryCounts}
                topCategoryName={topCategory.name}
                totalIdeas={totalIdeas}
                nicheLabel={
                  latestReport?.target_niche ||
                  settings?.niche ||
                  "AI & Software Engineering"
                }
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
              />
            )}
          </div>

          <div className="lg:col-span-4 bg-white rounded-2xl border border-[#E4E4E7] p-5 md:p-6 flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#0D0D0F]">
                Positioning &amp; target
              </h2>
              <Link
                href="/settings"
                aria-label="Edit creator positioning"
                className="h-8 w-8 rounded-lg border border-[#E4E4E7] flex items-center justify-center text-zinc-600 hover:text-[#0D0D0F] hover:border-zinc-300 transition-colors"
              >
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-medium text-[#0D0D0F]">
                    Active Niche
                  </span>
                  <span className="text-zinc-600 truncate max-w-[170px]">
                    {settings?.niche ||
                      latestReport?.target_niche ||
                      "Not configured"}
                  </span>
                </div>
                <div className="h-5 rounded-md bg-zinc-100 overflow-hidden p-0.5">
                  <div
                    className={`h-full rounded-sm flex items-center justify-end pr-2 ${settings?.niche
                      ? "w-4/5 bg-hatch-orange"
                      : "w-1/4 bg-zinc-300"
                      }`}
                  >
                    <span className="text-[10px] font-semibold text-white font-mono">
                      {settings?.niche ? "Saved" : "Default"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#0D0D0F]">
                    Batch Target
                  </span>
                  <span className="text-zinc-600 font-mono tabular-nums">
                    {totalIdeas} / 10 ideas
                  </span>
                </div>
                <div className="h-5 rounded-md bg-zinc-100 overflow-hidden p-0.5">
                  <div
                    style={{ width: `${Math.min(100, totalIdeas * 10)}%` }}
                    className="h-full rounded-sm bg-hatch-dark flex items-center justify-end pr-2"
                  >
                    {totalIdeas > 0 && (
                      <span className="text-[10px] font-semibold text-white font-mono">
                        {Math.min(100, totalIdeas * 10)}%
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-[10px] bg-[#F4F4F5] border border-[#E4E4E7] p-3 space-y-1">
                <p className="text-[11px] font-semibold text-zinc-600 uppercase tracking-wider">
                  Persona
                </p>
                <p className="text-xs text-[#0D0D0F] line-clamp-3 leading-relaxed">
                  {settings?.user_positioning ||
                    latestReport?.user_positioning ||
                    "Configure your creator positioning in Settings to tailor every synthesized hook."}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Row: Latest Ideas Feed + Category Mix */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E4E4E7] p-5 md:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-[#0D0D0F]">
                Latest content ideas
              </h2>
              <div className="flex items-center gap-3">
                <span className="text-xs text-zinc-600 font-mono tabular-nums">
                  {filteredIdeas.length} items
                </span>
                {ideas.length > 0 && (
                  <Link
                    href="/ideas"
                    className="text-xs font-semibold text-[#0D0D0F] hover:text-[#F05223] transition-colors"
                  >
                    View all
                  </Link>
                )}
              </div>
            </div>

            {reportPending ? (
              <div className="divide-y divide-zinc-100">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="py-3.5 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 flex-1 min-w-0">
                      <Skeleton className="h-9 w-9 rounded-full shrink-0" />
                      <div className="space-y-1.5 flex-1">
                        <Skeleton className="h-3.5 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </div>
                    <Skeleton className="h-6 w-24 rounded-lg hidden sm:block shrink-0" />
                  </div>
                ))}
              </div>
            ) : reportError && !isNoReportYet ? (
              <ErrorState
                title="Could not load latest report"
                message={
                  reportError instanceof Error
                    ? reportError.message
                    : "Unexpected error loading report."
                }
                onRetry={() => void refetchLatest()}
              />
            ) : filteredIdeas.length === 0 ? (
              <EmptyState
                title={
                  ideas.length === 0
                    ? "No research reports yet"
                    : "No ideas match your filter"
                }
                description={
                  ideas.length === 0
                    ? "Run your first AI research synthesis to generate 10 grounded content ideas."
                    : "Try clearing the search query or switching to All categories."
                }
                action={
                  ideas.length === 0 ? (
                    <Button type="button" onClick={() => setTriggerOpen(true)}>
                      Run first research
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setSearchQuery("");
                        setSelectedCategory("All");
                      }}
                    >
                      Reset filters
                    </Button>
                  )
                }
              />
            ) : (
              <div className="divide-y divide-zinc-100">
                {filteredIdeas.slice(0, 6).map((idea) => {
                  const isHot = idea.category === "Debate / Hot Take";
                  return (
                    <button
                      key={idea.id}
                      type="button"
                      onClick={() => setSelectedIdea(idea)}
                      className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-zinc-50 px-2.5 -mx-2.5 rounded-[10px] transition-colors"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 ${isHot
                            ? "bg-[#F05223] text-white"
                            : "bg-[#0D0D0F] text-white"
                            }`}
                        >
                          {isHot ? (
                            <Flame className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Layers className="h-4 w-4" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-[#0D0D0F] truncate">
                            {idea.topic_title}
                          </p>
                          <p className="text-xs text-zinc-600 truncate">
                            {idea.source_technical_topic ||
                              idea.technical_datapoint}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span
                          className={`hidden sm:inline-flex px-2.5 py-1 rounded-lg text-[11px] font-medium border ${isHot
                            ? "border-[#F05223]/30 bg-[#F05223]/10 text-[#C2410C]"
                            : "border-[#E4E4E7] bg-[#F4F4F5] text-zinc-700"
                            }`}
                        >
                          {idea.category}
                        </span>
                        <ArrowUpRight
                          className="h-4 w-4 text-zinc-500"
                          aria-hidden="true"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-4">
            {reportPending ? (
              <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 md:p-6 flex flex-col justify-between h-full space-y-6">
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-3 w-40" />
                </div>
                <Skeleton className="h-24 w-48 mx-auto rounded-t-full" />
                <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>
            ) : (
              <CategoryMixArc
                totalIdeas={totalIdeas}
                hotTakeShare={hotTakeShare}
                utilityShare={utilityShare}
                otherShare={otherShare}
              />
            )}
          </div>
        </div>
      </div>

      <IdeaDetailDrawer
        idea={selectedIdea}
        onClose={() => setSelectedIdea(null)}
      />

      <TriggerResearchModal
        open={triggerOpen}
        onClose={() => setTriggerOpen(false)}
        defaultNiche={settings?.niche}
        defaultPositioning={settings?.user_positioning}
        defaultLanguage={settings?.language}
        onSuccess={() => {
          router.push("/ideas?fresh=1");
        }}
      />
    </>
  );
}
