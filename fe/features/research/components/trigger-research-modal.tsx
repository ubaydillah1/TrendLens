"use client";

import Link from "next/link";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  X,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { OutputLanguage } from "@/features/settings";
import { ApiError } from "@/lib/api";
import { useTriggerResearch } from "../queries/use-research";

const PIPELINE_STAGES = [
  "Fetching Hacker News topics",
  "Planning YouTube search angles",
  "Extracting spoken hooks",
  "Synthesizing 10 ideas",
];

interface TriggerResearchModalProps {
  open: boolean;
  onClose: () => void;
  defaultNiche?: string;
  defaultPositioning?: string;
  defaultLanguage?: OutputLanguage;
  onSuccess?: () => void;
}

export function TriggerResearchModal({
  open,
  onClose,
  defaultNiche = "",
  defaultPositioning = "",
  defaultLanguage = "id",
  onSuccess,
}: TriggerResearchModalProps) {
  const trigger = useTriggerResearch();
  const [languageDraft, setLanguageDraft] = useState<OutputLanguage | null>(
    null,
  );
  const [showOverrides, setShowOverrides] = useState(false);
  const [niche, setNiche] = useState("");
  const [positioning, setPositioning] = useState("");
  const [stageIndex, setStageIndex] = useState(0);

  const selectedLanguage: OutputLanguage =
    languageDraft ?? defaultLanguage ?? "id";

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !trigger.isPending) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, trigger.isPending, onClose]);

  useEffect(() => {
    if (!trigger.isPending) return;
    const timer = window.setInterval(() => {
      setStageIndex((prev) =>
        prev < PIPELINE_STAGES.length - 1 ? prev + 1 : prev,
      );
    }, 6000);
    return () => window.clearInterval(timer);
  }, [trigger.isPending]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStageIndex(0);
    try {
      await trigger.mutateAsync({
        language: selectedLanguage,
        niche: showOverrides && niche.trim() ? niche.trim() : undefined,
        user_positioning:
          showOverrides && positioning.trim() ? positioning.trim() : undefined,
      });
      setNiche("");
      setPositioning("");
      setShowOverrides(false);
      setLanguageDraft(null);
      onSuccess?.();
      onClose();
    } catch {
      // error is displayed via trigger.error
    }
  };

  const errorMessage =
    trigger.error instanceof ApiError
      ? trigger.error.message
      : trigger.error
        ? "Failed to complete research pipeline."
        : "";

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={() => {
        if (!trigger.isPending) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="trigger-modal-title"
        className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2
              id="trigger-modal-title"
              className="text-base font-semibold text-foreground"
            >
              Run daily research
            </h2>
            <p className="text-xs text-muted-foreground">
              Uses your saved creator positioning and generates 10 fresh ideas.
            </p>
          </div>
          <button
            type="button"
            disabled={trigger.isPending}
            onClick={onClose}
            aria-label="Close modal"
            className="h-9 w-9 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-zinc-300 dark:hover:border-zinc-600 disabled:opacity-40"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Read-only summary of saved positioning */}
        <div className="rounded-[10px] border border-border bg-secondary p-3.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Active positioning
            </span>
            <Link
              href="/settings"
              onClick={onClose}
              className="text-xs font-semibold text-foreground hover:text-[#F05223] transition-colors"
            >
              Edit defaults
            </Link>
          </div>
          <p className="text-xs font-semibold text-foreground">
            {defaultNiche || "AI & Software Engineering"}
          </p>
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
            {defaultPositioning ||
              "Pragmatic Senior Backend Engineer, skeptical of AI hype, focuses on real architecture and cost efficiency"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Output Language Quick Picker */}
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-foreground block">
              Output language
            </span>
            <div
              role="radiogroup"
              aria-label="Output language"
              className="grid grid-cols-2 gap-2"
            >
              {(
                [
                  { value: "id", label: "Bahasa Indonesia" },
                  { value: "en", label: "English" },
                ] as const
              ).map((opt) => {
                const active = selectedLanguage === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={trigger.isPending}
                    onClick={() => setLanguageDraft(opt.value)}
                    className={`h-10 rounded-lg border text-xs font-semibold transition-colors ${
                      active
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card text-muted-foreground border-border hover:text-foreground hover:border-zinc-300 dark:hover:border-zinc-600"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Collapsible One-off Override */}
          <div className="space-y-3">
            <button
              type="button"
              disabled={trigger.isPending}
              onClick={() => setShowOverrides((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              {showOverrides ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Customize niche or persona for this run only</span>
            </button>

            {showOverrides && (
              <div className="space-y-3 pt-1">
                <div className="space-y-1.5">
                  <Label htmlFor="override-niche">One-off Niche Override</Label>
                  <Input
                    id="override-niche"
                    type="text"
                    disabled={trigger.isPending}
                    value={niche}
                    onChange={(e) => setNiche(e.target.value)}
                    placeholder={defaultNiche || "AI & Software Engineering"}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="override-positioning">
                    One-off Positioning Override
                  </Label>
                  <Textarea
                    id="override-positioning"
                    rows={3}
                    disabled={trigger.isPending}
                    value={positioning}
                    onChange={(e) => setPositioning(e.target.value)}
                    placeholder={
                      defaultPositioning ||
                      "Pragmatic Senior Backend Engineer, skeptical of AI hype"
                    }
                  />
                </div>
              </div>
            )}
          </div>

          {trigger.isPending && (
            <div
              role="status"
              className="rounded-[10px] border border-border bg-secondary p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-foreground">
                  Running LangGraph pipeline
                </span>
                <span className="font-mono text-muted-foreground">
                  Typically 20 to 60s
                </span>
              </div>
              <ul className="space-y-1.5">
                {PIPELINE_STAGES.map((stage, idx) => {
                  const done = idx < stageIndex;
                  const active = idx === stageIndex;
                  return (
                    <li
                      key={stage}
                      className="flex items-center gap-2 text-xs text-muted-foreground"
                    >
                      {done ? (
                        <CheckCircle2
                          className="h-3.5 w-3.5 text-emerald-600 shrink-0"
                          aria-hidden="true"
                        />
                      ) : active ? (
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin text-[#F05223] shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <span className="h-3.5 w-3.5 rounded-full border border-border shrink-0" />
                      )}
                      <span
                        className={active ? "font-semibold text-foreground" : ""}
                      >
                        {stage}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {errorMessage && (
            <p
              role="alert"
              className="text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 rounded-[10px] px-3 py-2.5"
            >
              {errorMessage}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              disabled={trigger.isPending}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={trigger.isPending}>
              {trigger.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              <span>
                {trigger.isPending ? "Synthesizing..." : "Start synthesis"}
              </span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
