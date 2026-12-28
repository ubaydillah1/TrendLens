"use client";

import { CheckCircle2, Loader2, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  onSuccess?: () => void;
}

export function TriggerResearchModal({
  open,
  onClose,
  defaultNiche = "",
  defaultPositioning = "",
  onSuccess,
}: TriggerResearchModalProps) {
  const trigger = useTriggerResearch();
  const [niche, setNiche] = useState("");
  const [positioning, setPositioning] = useState("");
  const [stageIndex, setStageIndex] = useState(0);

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
        niche: niche.trim() || undefined,
        user_positioning: positioning.trim() || undefined,
      });
      setNiche("");
      setPositioning("");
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
      className="fixed inset-0 z-50 bg-black/35 flex items-center justify-center p-4"
      onClick={() => {
        if (!trigger.isPending) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="trigger-modal-title"
        className="w-full max-w-lg rounded-2xl border border-[#E4E4E7] bg-white p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2
              id="trigger-modal-title"
              className="text-base font-semibold text-[#0D0D0F]"
            >
              Run AI research synthesis
            </h2>
            <p className="text-xs text-zinc-600">
              Leave fields blank to use your saved positioning settings.
            </p>
          </div>
          <button
            type="button"
            disabled={trigger.isPending}
            onClick={onClose}
            aria-label="Close modal"
            className="h-9 w-9 rounded-lg border border-[#E4E4E7] flex items-center justify-center text-zinc-600 hover:text-[#0D0D0F] hover:border-zinc-300 disabled:opacity-40"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="override-niche">
              One-off Niche Override (optional)
            </Label>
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
              One-off Positioning Override (optional)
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

          {trigger.isPending && (
            <div
              role="status"
              className="rounded-[10px] border border-[#E4E4E7] bg-[#F4F4F5] p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#0D0D0F]">
                  Running LangGraph pipeline
                </span>
                <span className="font-mono text-zinc-600">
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
                      className="flex items-center gap-2 text-xs text-zinc-700"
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
                        <span className="h-3.5 w-3.5 rounded-full border border-zinc-300 shrink-0" />
                      )}
                      <span className={active ? "font-semibold text-[#0D0D0F]" : ""}>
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
              className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-[10px] px-3 py-2.5"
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
