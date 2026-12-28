"use client";

import { Check, Copy, Flame, Layers } from "lucide-react";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/common/app-shell";
import { EmptyState, ErrorState } from "@/components/common/state-blocks";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { useLatestReport } from "../queries/use-research";
import { CONTENT_CATEGORIES, type ContentIdea } from "../types/research.types";
import { IdeaDetailDrawer } from "./idea-detail-drawer";

const FILTER_OPTIONS = ["All", ...CONTENT_CATEGORIES] as const;

export function ContentIdeasView() {
  const {
    data: report,
    isPending,
    error,
    refetch,
  } = useLatestReport();

  const [searchQuery, setSearchQuery] = useState("");
  const [category, setCategory] = useState<string>("All");
  const [selectedIdea, setSelectedIdea] = useState<ContentIdea | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const isNoReportYet = error instanceof ApiError && error.status === 404;

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (report?.ideas ?? []).filter((idea) => {
      const catOk = category === "All" || idea.category === category;
      const qOk =
        !q ||
        idea.topic_title.toLowerCase().includes(q) ||
        idea.technical_datapoint.toLowerCase().includes(q) ||
        idea.source_technical_topic.toLowerCase().includes(q) ||
        idea.viral_hooks.some((h) => h.toLowerCase().includes(q));
      return catOk && qOk;
    });
  }, [report, category, searchQuery]);

  const copyTopHook = async (id: string, hook: string) => {
    try {
      await navigator.clipboard.writeText(hook);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === id ? null : curr));
      }, 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <AppShell searchQuery={searchQuery} onSearchChange={setSearchQuery}>
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#0D0D0F]">
              Content ideas
            </h1>
            <p className="text-xs text-zinc-600 mt-1">
              {report?.target_niche || "Latest synthesized batch"} (
              <span className="font-mono tabular-nums">{filtered.length}</span>{" "}
              ideas)
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Filter ideas by category"
          className="flex items-center gap-2 flex-wrap"
        >
          {FILTER_OPTIONS.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(cat)}
                className={`min-h-10 px-3.5 rounded-lg text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#0D0D0F] text-white"
                    : "bg-white border border-[#E4E4E7] text-zinc-700 hover:text-[#0D0D0F] hover:border-zinc-300"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {isPending ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-[#E4E4E7] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Skeleton className="h-6 w-28 rounded-lg" />
                    <Skeleton className="h-8 w-24 rounded-lg" />
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-5/6" />
                    <Skeleton className="h-3.5 w-full" />
                    <Skeleton className="h-3.5 w-2/3" />
                  </div>
                </div>
                <div className="pt-3 border-t border-zinc-100 flex items-center justify-between gap-3">
                  <Skeleton className="h-3 w-40" />
                  <Skeleton className="h-8 w-20 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : error && !isNoReportYet ? (
          <ErrorState
            title="Could not load content ideas"
            message={
              error instanceof Error
                ? error.message
                : "Unexpected error loading ideas."
            }
            onRetry={() => void refetch()}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No ideas found"
            description={
              isNoReportYet
                ? "Run a research synthesis from the sidebar or topbar to generate 10 tailored ideas."
                : "No ideas match your current search or category filter."
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((idea) => {
              const isHot = idea.category === "Debate / Hot Take";
              const topHook = idea.viral_hooks?.[0] ?? "";
              const copied = copiedId === idea.id;

              return (
                <article
                  key={idea.id}
                  className="bg-white rounded-2xl border border-[#E4E4E7] p-5 flex flex-col justify-between gap-4 hover:border-zinc-300 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                          isHot
                            ? "bg-[#F05223]/10 text-[#C2410C]"
                            : "bg-[#F4F4F5] text-[#0D0D0F]"
                        }`}
                      >
                        {isHot ? (
                          <Flame className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Layers className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{idea.category}</span>
                      </span>

                      {topHook && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => copyTopHook(idea.id, topHook)}
                          className="h-8 px-2.5"
                        >
                          {copied ? (
                            <>
                              <Check
                                className="h-3.5 w-3.5 text-emerald-600"
                                aria-hidden="true"
                              />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Copy hook</span>
                            </>
                          )}
                        </Button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedIdea(idea)}
                      className="text-left block w-full space-y-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D0D0F] rounded-md"
                    >
                      <h2 className="text-[15px] font-semibold text-[#0D0D0F] leading-snug hover:text-[#F05223] transition-colors">
                        {idea.topic_title}
                      </h2>
                      {topHook && (
                        <p className="text-xs text-zinc-600 line-clamp-2 leading-relaxed">
                          &ldquo;{topHook}&rdquo;
                        </p>
                      )}
                    </button>
                  </div>

                  <div className="pt-3 border-t border-zinc-100 flex items-center justify-between gap-3">
                    <span className="text-[11px] font-mono text-zinc-600 truncate">
                      {idea.technical_datapoint || idea.source_technical_topic}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedIdea(idea)}
                      className="shrink-0 h-8 px-2.5"
                    >
                      Open script
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <IdeaDetailDrawer
        idea={selectedIdea}
        onClose={() => setSelectedIdea(null)}
      />
    </AppShell>
  );
}
