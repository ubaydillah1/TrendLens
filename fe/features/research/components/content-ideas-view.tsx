"use client";

import { useSearchParams } from "next/navigation";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Flame,
  Layers,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useDashboardSearch } from "@/components/common/app-shell";
import { EmptyState, ErrorState } from "@/components/common/state-blocks";
import { Button } from "@/components/ui/button";
import {
  FilterDropdown,
  type FilterDropdownOption,
} from "@/components/ui/filter-dropdown";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import {
  useAllIdeas,
  useLatestReport,
  useReportById,
  useReportHistory,
} from "../queries/use-research";
import { CONTENT_CATEGORIES } from "../types/research.types";
import { IdeaDetailDrawer } from "./idea-detail-drawer";

const FILTER_OPTIONS = ["All", ...CONTENT_CATEGORIES] as const;
const PAGE_SIZE = 6;

function formatReportTimestamp(iso?: string): string {
  if (!iso) return "Unknown date";
  return `${iso.slice(0, 16).replace("T", " ")} UTC`;
}

export function ContentIdeasView() {
  const searchParams = useSearchParams();
  const [freshDismissed, setFreshDismissed] = useState(false);
  const showFreshBanner =
    searchParams.get("fresh") === "1" && !freshDismissed;

  const { data: history } = useReportHistory(25, 0);
  const [selectedBatchId, setSelectedBatchId] = useState<string>("");

  const effectiveBatchId = selectedBatchId || history?.[0]?.id || "latest";
  const isAllMode = effectiveBatchId === "all";
  const isLatestMode = effectiveBatchId === "latest";

  const latestQuery = useLatestReport(isLatestMode);
  const specificQuery = useReportById(
    !isAllMode && !isLatestMode ? effectiveBatchId : "",
  );
  const allIdeasQuery = useAllIdeas(100, 0, isAllMode);

  const report = isAllMode
    ? undefined
    : isLatestMode
      ? latestQuery.data
      : specificQuery.data;

  const isPending = isAllMode
    ? allIdeasQuery.isPending
    : isLatestMode
      ? latestQuery.isPending
      : specificQuery.isPending;

  const error = isAllMode
    ? allIdeasQuery.error
    : isLatestMode
      ? latestQuery.error
      : specificQuery.error;

  const refetch = isAllMode
    ? allIdeasQuery.refetch
    : isLatestMode
      ? latestQuery.refetch
      : specificQuery.refetch;

  const { searchQuery } = useDashboardSearch();
  const [category, setCategory] = useState<string>("All");
  const [page, setPage] = useState(1);
  const [prevSearch, setPrevSearch] = useState(searchQuery);
  if (searchQuery !== prevSearch) {
    setPrevSearch(searchQuery);
    setPage(1);
  }
  const [selectedIdeaId, setSelectedIdeaId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const isNoReportYet = error instanceof ApiError && error.status === 404;

  const sourceIdeas = useMemo(() => {
    if (isAllMode) return allIdeasQuery.data?.ideas ?? [];
    return report?.ideas ?? [];
  }, [isAllMode, allIdeasQuery.data, report]);

  const batchOptions = useMemo<FilterDropdownOption[]>(() => {
    const opts: FilterDropdownOption[] = [
      {
        value: "all",
        label: "All ideas",
        subtitle: "Combined library across every run",
      },
    ];
    if (history && history.length > 0) {
      history.forEach((item, idx) => {
        opts.push({
          value: item.id,
          label: formatReportTimestamp(item.created_at || item.date),
          subtitle: item.target_niche || "AI & Software Engineering",
          badge: idx === 0 ? "Latest" : undefined,
        });
      });
    }
    return opts;
  }, [history]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sourceIdeas.filter((idea) => {
      const catOk = category === "All" || idea.category === category;
      const qOk =
        !q ||
        idea.topic_title.toLowerCase().includes(q) ||
        idea.technical_datapoint.toLowerCase().includes(q) ||
        idea.source_technical_topic.toLowerCase().includes(q) ||
        idea.viral_hooks.some((h) => h.toLowerCase().includes(q));
      return catOk && qOk;
    });
  }, [sourceIdeas, category, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const paginatedIdeas = filtered.slice(pageStart, pageStart + PAGE_SIZE);

  const selectedIndex = useMemo(
    () =>
      selectedIdeaId
        ? filtered.findIndex((item) => item.id === selectedIdeaId)
        : -1,
    [filtered, selectedIdeaId],
  );
  const selectedIdea =
    selectedIndex >= 0 ? (filtered[selectedIndex] ?? null) : null;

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
    <>
      <div className="space-y-5">
        {showFreshBanner && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/50 px-4 py-3 flex items-center justify-between gap-3 text-xs text-emerald-900 dark:text-emerald-200"
          >
            <span className="font-medium">
              Fresh batch ready: your synthesized content ideas are loaded
              below.
            </span>
            <button
              type="button"
              onClick={() => setFreshDismissed(true)}
              aria-label="Dismiss notification"
              className="p-1 rounded-md text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Content ideas
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              {isAllMode
                ? "All generated ideas across runs"
                : report?.target_niche || "Latest synthesized batch"}{" "}
              (<span className="font-mono tabular-nums">{filtered.length}</span>{" "}
              ideas)
            </p>
          </div>

          {history && history.length > 0 && (
            <FilterDropdown
              ariaLabel="Filter ideas by batch"
              value={effectiveBatchId}
              options={batchOptions}
              onChange={(nextVal) => {
                setSelectedBatchId(nextVal);
                setPage(1);
                setSelectedIdeaId(null);
              }}
            />
          )}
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
                onClick={() => {
                  setCategory(cat);
                  setPage(1);
                }}
                className={`min-h-10 px-3.5 rounded-lg text-xs font-medium transition-colors ${active
                  ? "bg-primary text-primary-foreground"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground hover:border-zinc-300 dark:hover:border-zinc-600"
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
                className="bg-card rounded-2xl border border-border p-5 flex flex-col justify-between gap-4"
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
                <div className="pt-3 border-t border-border flex items-center justify-between gap-3">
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
                ? "Run a research synthesis from the sidebar to generate 10 tailored ideas."
                : "No ideas match your current search or category filter."
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {paginatedIdeas.map((idea, idx) => {
                const isHot = idea.category === "Debate / Hot Take";
                const topHook = idea.viral_hooks?.[0] ?? "";
                const copied = copiedId === idea.id;
                const displayNumber = String(pageStart + idx + 1).padStart(
                  2,
                  "0",
                );

                return (
                  <article
                    key={idea.id}
                    className="bg-card rounded-2xl border border-border p-5 flex flex-col justify-between gap-4 hover:border-zinc-300 dark:hover:border-zinc-600 transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-xs font-mono font-semibold text-muted-foreground tabular-nums">
                            {displayNumber}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold truncate ${isHot
                              ? "bg-[#F05223]/10 text-[#C2410C] dark:text-[#F05223]"
                              : "bg-secondary text-foreground"
                              }`}
                          >
                            {isHot ? (
                              <Flame
                                className="h-3 w-3 shrink-0"
                                aria-hidden="true"
                              />
                            ) : (
                              <Layers
                                className="h-3 w-3 shrink-0"
                                aria-hidden="true"
                              />
                            )}
                            <span className="truncate">{idea.category}</span>
                          </span>
                        </div>

                        {topHook && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => copyTopHook(idea.id, topHook)}
                            className="h-8 px-2.5 shrink-0"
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
                                <Copy
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>Copy hook</span>
                              </>
                            )}
                          </Button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedIdeaId(idea.id)}
                        className="text-left block w-full space-y-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
                      >
                        <h2 className="text-[15px] font-semibold text-foreground leading-snug hover:text-[#F05223] transition-colors">
                          {idea.topic_title}
                        </h2>
                        {topHook && (
                          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                            &ldquo;{topHook}&rdquo;
                          </p>
                        )}
                      </button>
                    </div>

                    <div className="pt-3 border-t border-border flex items-center justify-between gap-3">
                      <span className="text-[11px] font-mono text-muted-foreground truncate">
                        {idea.technical_datapoint || idea.source_technical_topic}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedIdeaId(idea.id)}
                        className="shrink-0 h-8 px-2.5"
                      >
                        Open script
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2">
                <p className="text-xs text-muted-foreground font-mono tabular-nums">
                  Page {safePage} of {totalPages} ({filtered.length} ideas)
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Previous</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <IdeaDetailDrawer
        idea={selectedIdea}
        onClose={() => setSelectedIdeaId(null)}
        currentIndex={selectedIndex >= 0 ? selectedIndex : undefined}
        totalCount={filtered.length}
        onPrev={
          selectedIndex > 0
            ? () => setSelectedIdeaId(filtered[selectedIndex - 1].id)
            : undefined
        }
        onNext={
          selectedIndex >= 0 && selectedIndex < filtered.length - 1
            ? () => setSelectedIdeaId(filtered[selectedIndex + 1].id)
            : undefined
        }
      />
    </>
  );
}
