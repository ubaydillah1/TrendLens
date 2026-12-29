"use client";

import { ArrowUpRight, Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { EmptyState, ErrorState } from "@/components/common/state-blocks";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useReportById, useReportHistory } from "../queries/use-research";
import type { ContentIdea } from "../types/research.types";
import { IdeaDetailDrawer } from "./idea-detail-drawer";
import { SourceNewsPanel } from "./source-news-panel";

const PAGE_SIZE = 10;

export function ResearchHistoryView() {
  const [offset, setOffset] = useState(0);
  const {
    data: reports,
    isPending,
    error,
    refetch,
  } = useReportHistory(PAGE_SIZE, offset);

  const [selectedReportId, setSelectedReportId] = useState("");
  const activeReportId = selectedReportId || reports?.[0]?.id || "";

  const {
    data: reportDetail,
    isPending: detailPending,
    error: detailError,
    refetch: refetchDetail,
  } = useReportById(activeReportId);

  const [selectedIdea, setSelectedIdea] = useState<ContentIdea | null>(null);

  return (
    <>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0D0D0F]">
            Research history
          </h1>
          <p className="text-xs text-zinc-600 mt-1">
            Browse past synthesized reports and inspect their ideas.
          </p>
        </div>

        {error ? (
          <ErrorState
            title="Could not load report history"
            message={
              error instanceof Error
                ? error.message
                : "Unexpected error fetching history."
            }
            onRetry={() => void refetch()}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Master List */}
            <div className="lg:col-span-4 bg-white rounded-2xl border border-[#E4E4E7] p-4 space-y-3 h-fit">
              <div className="flex items-center justify-between px-1">
                <p className="text-xs font-semibold text-zinc-600">
                  Saved runs
                </p>
                <span className="text-xs font-mono tabular-nums text-zinc-600">
                  {reports?.length ?? 0} shown
                </span>
              </div>

              {isPending ? (
                <div className="space-y-2">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="p-3 rounded-[10px] border border-[#E4E4E7] space-y-2"
                    >
                      <Skeleton className="h-3 w-20" />
                      <Skeleton className="h-4 w-44" />
                    </div>
                  ))}
                </div>
              ) : !reports || reports.length === 0 ? (
                <p className="text-xs text-zinc-600 px-2 py-6 text-center">
                  No historical reports yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {reports.map((r) => {
                    const active = r.id === activeReportId;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setSelectedReportId(r.id)}
                        className={`w-full text-left p-3 rounded-[10px] border transition-colors ${
                          active
                            ? "bg-[#0D0D0F] text-white border-[#0D0D0F]"
                            : "bg-white border-[#E4E4E7] hover:border-zinc-300 text-[#0D0D0F]"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-[11px] font-mono opacity-80">
                          <Calendar className="h-3 w-3" aria-hidden="true" />
                          <span>{r.date.slice(0, 10)}</span>
                        </div>
                        <p className="text-[13px] font-semibold mt-1 truncate">
                          {r.target_niche || "AI & Software Engineering"}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={offset === 0}
                  onClick={() => setOffset((o) => Math.max(0, o - PAGE_SIZE))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Previous</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!reports || reports.length < PAGE_SIZE}
                  onClick={() => setOffset((o) => o + PAGE_SIZE)}
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>

            {/* Detail Panel */}
            <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E4E4E7] p-5 md:p-6 space-y-4">
              {!activeReportId ? (
                <EmptyState
                  title="No report selected"
                  description="Run your first AI research synthesis to see archived reports here."
                />
              ) : detailPending ? (
                <div className="space-y-4">
                  <div className="border-b border-zinc-100 pb-4 space-y-2">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-5 w-52" />
                    <Skeleton className="h-3.5 w-3/4" />
                  </div>
                  <div className="divide-y divide-zinc-100">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className="py-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="space-y-1.5 flex-1">
                          <Skeleton className="h-3.5 w-3/4" />
                          <Skeleton className="h-3 w-1/2" />
                        </div>
                        <Skeleton className="h-4 w-4 rounded-sm" />
                      </div>
                    ))}
                  </div>
                </div>
              ) : detailError ? (
                <ErrorState
                  title="Could not load report details"
                  message={
                    detailError instanceof Error
                      ? detailError.message
                      : "Unexpected error loading report."
                  }
                  onRetry={() => void refetchDetail()}
                />
              ) : !reportDetail ? (
                <EmptyState
                  title="Report not found"
                  description="Select another report from the list."
                />
              ) : (
                <>
                  <div className="border-b border-zinc-100 pb-4">
                    <p className="text-xs font-mono text-zinc-600">
                      {reportDetail.date.slice(0, 10)}
                    </p>
                    <h2 className="text-lg font-semibold text-[#0D0D0F] mt-0.5">
                      {reportDetail.target_niche}
                    </h2>
                    <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                      {reportDetail.user_positioning}
                    </p>
                  </div>

                  <div className="divide-y divide-zinc-100">
                    {reportDetail.ideas?.map((idea) => (
                      <button
                        key={idea.id}
                        type="button"
                        onClick={() => setSelectedIdea(idea)}
                        className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:bg-zinc-50 px-2.5 -mx-2.5 rounded-[10px] transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-[#0D0D0F] truncate">
                            {idea.topic_title}
                          </p>
                          <p className="text-xs text-zinc-600 truncate">
                            {idea.category} · {idea.technical_datapoint}
                          </p>
                        </div>
                        <ArrowUpRight
                          className="h-4 w-4 text-zinc-500 shrink-0"
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>

                  <div className="pt-2">
                    <SourceNewsPanel sources={reportDetail.raw_news} />
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <IdeaDetailDrawer
        idea={selectedIdea}
        onClose={() => setSelectedIdea(null)}
        rawNews={reportDetail?.raw_news}
      />
    </>
  );
}
