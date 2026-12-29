"use client";

import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  MessageSquare,
  Newspaper,
} from "lucide-react";
import { useState } from "react";
import type { SourceNewsItem } from "../types/research.types";

interface SourceNewsPanelProps {
  sources?: SourceNewsItem[];
}

export function SourceNewsPanel({ sources = [] }: SourceNewsPanelProps) {
  const [expanded, setExpanded] = useState(false);

  if (!sources || sources.length === 0) return null;

  return (
    <section className="bg-white rounded-2xl border border-[#E4E4E7] overflow-hidden">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-zinc-50 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 rounded-lg bg-[#F4F4F5] border border-[#E4E4E7] flex items-center justify-center text-[#0D0D0F] shrink-0">
            <Newspaper className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#0D0D0F]">
              All ingested news sources (
              <span className="font-mono tabular-nums">{sources.length}</span>)
            </p>
            <p className="text-xs text-zinc-600 truncate">
              Every Hacker News and Lobsters story the AI read for this batch
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D0D0F] shrink-0">
          <span>{expanded ? "Hide" : "Show all"}</span>
          {expanded ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="border-t border-[#E4E4E7] divide-y divide-zinc-100 max-h-[420px] overflow-y-auto px-5">
          {sources.map((item, idx) => (
            <div
              key={`${item.source}-${idx}`}
              className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <span className="text-[11px] font-mono text-zinc-500 tabular-nums pt-0.5 shrink-0">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-semibold text-[#0D0D0F] leading-snug">
                    {item.topic}
                  </p>
                  <div className="flex items-center gap-2 text-[11px] text-zinc-600 font-mono tabular-nums">
                    <span className="px-1.5 py-0.5 rounded bg-[#F4F4F5] text-[#0D0D0F] font-sans font-medium">
                      {item.source}
                    </span>
                    <span>{item.engagement_score} pts</span>
                    <span>{item.comments_count} comments</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 pl-6 sm:pl-0">
                {item.article_url && (
                  <a
                    href={item.article_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E4E4E7] text-[11px] font-medium text-[#0D0D0F] hover:border-[#0D0D0F] transition-colors"
                  >
                    <span>Article</span>
                    <ExternalLink
                      className="h-3 w-3 text-zinc-500"
                      aria-hidden="true"
                    />
                  </a>
                )}
                {item.discussion_url && (
                  <a
                    href={item.discussion_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E4E4E7] text-[11px] font-medium text-[#0D0D0F] hover:border-[#0D0D0F] transition-colors"
                  >
                    <MessageSquare
                      className="h-3 w-3 text-zinc-600"
                      aria-hidden="true"
                    />
                    <span>Discussion</span>
                    <ExternalLink
                      className="h-3 w-3 text-zinc-500"
                      aria-hidden="true"
                    />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
