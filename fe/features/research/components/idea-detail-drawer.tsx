"use client";

import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Flame,
  MessageSquare,
  Video,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { ContentIdea, SourceNewsItem } from "../types/research.types";
import { SourceNewsPanel } from "./source-news-panel";

interface IdeaDetailDrawerProps {
  idea: ContentIdea | null;
  onClose: () => void;
  rawNews?: SourceNewsItem[];
  currentIndex?: number;
  totalCount?: number;
  onPrev?: () => void;
  onNext?: () => void;
}

export function IdeaDetailDrawer({
  idea,
  onClose,
  rawNews,
  currentIndex,
  totalCount,
  onPrev,
  onNext,
}: IdeaDetailDrawerProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!idea) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "ArrowLeft" && onPrev) {
        e.preventDefault();
        onPrev();
      } else if (e.key === "ArrowRight" && onNext) {
        e.preventDefault();
        onNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [idea, onClose, onPrev, onNext]);

  if (!idea) return null;

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1500);
    } catch {
      // ignore clipboard failures in restricted contexts
    }
  };

  const showNav =
    typeof currentIndex === "number" &&
    typeof totalCount === "number" &&
    totalCount > 1;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/35 flex justify-end"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="idea-drawer-title"
        className="w-full max-w-xl bg-white h-full overflow-y-auto border-l border-[#E4E4E7] p-6 md:p-7 space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-zinc-100">
          {showNav ? (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!onPrev}
                onClick={onPrev}
                aria-label="Previous idea"
                className="h-8 px-2.5"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Prev</span>
              </Button>
              <span className="text-xs font-mono tabular-nums text-zinc-600 px-1">
                {String(currentIndex + 1).padStart(2, "0")} /{" "}
                {String(totalCount).padStart(2, "0")}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!onNext}
                onClick={onNext}
                aria-label="Next idea"
                className="h-8 px-2.5"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          ) : (
            <span className="text-xs font-semibold text-zinc-600">
              Script brief
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close idea details"
            className="h-9 w-9 rounded-lg border border-[#E4E4E7] flex items-center justify-center text-zinc-600 hover:text-[#0D0D0F] hover:border-zinc-300 shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-2">
          <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#F05223]/10 text-[#C2410C]">
            {idea.category}
          </span>
          <h2
            id="idea-drawer-title"
            className="text-lg font-semibold tracking-tight text-[#0D0D0F] leading-snug"
          >
            {idea.topic_title}
          </h2>
          {idea.source_technical_topic && (
            <p className="text-xs text-zinc-600">
              Source topic: {idea.source_technical_topic}
            </p>
          )}
        </div>

        {idea.technical_datapoint && (
          <div className="rounded-[10px] bg-[#F4F4F5] border border-[#E4E4E7] p-4 space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-600">
              Technical Datapoint
            </p>
            <p className="text-xs font-mono text-[#0D0D0F] leading-relaxed">
              {idea.technical_datapoint}
            </p>
          </div>
        )}

        {idea.viral_hooks?.length > 0 && (
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-600">
              Spoken Viral Hooks
            </h3>
            <div className="space-y-2">
              {idea.viral_hooks.map((hook, idx) => {
                const key = `hook-${idea.id}-${idx}`;
                const copied = copiedKey === key;
                return (
                  <div
                    key={key}
                    className="rounded-[10px] border border-[#E4E4E7] bg-white px-3.5 py-2.5 flex items-start justify-between gap-3"
                  >
                    <p className="text-xs text-[#0D0D0F] leading-relaxed">
                      &ldquo;{hook}&rdquo;
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => copyText(key, hook)}
                      aria-label={`Copy hook ${idx + 1}`}
                      className="shrink-0 h-8 px-2.5"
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
                          <span>Copy</span>
                        </>
                      )}
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {idea.visual_hook_direction && (
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-600">
              Visual Direction (0 to 3s)
            </h3>
            <p className="text-xs text-zinc-700 leading-relaxed">
              {idea.visual_hook_direction}
            </p>
          </div>
        )}

        {idea.content_outline?.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-600">
                Content Outline
              </h3>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  copyText(`outline-${idea.id}`, idea.content_outline.join("\n"))
                }
                className="h-8 px-2.5"
              >
                {copiedKey === `outline-${idea.id}` ? (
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
                    <span>Copy outline</span>
                  </>
                )}
              </Button>
            </div>
            <ol className="space-y-2">
              {idea.content_outline.map((step, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-xs text-zinc-700"
                >
                  <span className="h-5 w-5 rounded-md bg-[#0D0D0F] text-white text-[11px] font-mono font-semibold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3">
          {idea.engagement_cta && (
            <div className="rounded-2xl bg-[#0D0D0F] text-white p-4 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
                Engagement CTA
              </p>
              <p className="text-xs leading-relaxed">{idea.engagement_cta}</p>
            </div>
          )}
          {idea.why_it_works && (
            <div className="rounded-2xl border border-[#E4E4E7] p-4 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-600">
                Why It Works
              </p>
              <p className="text-xs text-zinc-700 leading-relaxed">
                {idea.why_it_works}
              </p>
            </div>
          )}
        </div>

        <div className="space-y-2.5 pt-3 border-t border-[#E4E4E7]">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-600">
            Triple Reference Pack
          </h3>
          <div className="flex flex-wrap gap-2">
            {idea.news_source_url && (
              <a
                href={idea.news_source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E4E4E7] text-xs font-medium text-[#0D0D0F] hover:border-[#0D0D0F] transition-colors"
              >
                <Flame
                  className="h-3.5 w-3.5 text-[#F05223]"
                  aria-hidden="true"
                />
                <span>News Source</span>
                <ExternalLink
                  className="h-3 w-3 text-zinc-500"
                  aria-hidden="true"
                />
              </a>
            )}
            {idea.community_discussion_url && (
              <a
                href={idea.community_discussion_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E4E4E7] text-xs font-medium text-[#0D0D0F] hover:border-[#0D0D0F] transition-colors"
              >
                <MessageSquare
                  className="h-3.5 w-3.5 text-zinc-600"
                  aria-hidden="true"
                />
                <span>HN / Discussion</span>
                <ExternalLink
                  className="h-3 w-3 text-zinc-500"
                  aria-hidden="true"
                />
              </a>
            )}
            {idea.inspiration_video_url && (
              <a
                href={idea.inspiration_video_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E4E4E7] text-xs font-medium text-[#0D0D0F] hover:border-[#0D0D0F] transition-colors"
              >
                <Video
                  className="h-3.5 w-3.5 text-[#F05223]"
                  aria-hidden="true"
                />
                <span>YouTube Hook</span>
                <ExternalLink
                  className="h-3 w-3 text-zinc-500"
                  aria-hidden="true"
                />
              </a>
            )}
          </div>
        </div>

        {rawNews && rawNews.length > 0 && (
          <SourceNewsPanel sources={rawNews} />
        )}
      </div>
    </div>
  );
}
