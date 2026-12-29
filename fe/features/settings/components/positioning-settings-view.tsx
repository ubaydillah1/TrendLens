"use client";

import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ErrorState } from "@/components/common/state-blocks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { TriggerResearchModal } from "@/features/research/components/trigger-research-modal";
import { ApiError } from "@/lib/api";
import { useSettings, useUpdateSettings } from "../queries/use-settings";
import type { OutputLanguage } from "../types/settings.types";

export function PositioningSettingsView() {
  const router = useRouter();
  const { data: settings, isPending, error, refetch } = useSettings();
  const updateSettings = useUpdateSettings();

  const [nicheDraft, setNicheDraft] = useState<string | null>(null);
  const [positioningDraft, setPositioningDraft] = useState<string | null>(null);
  const [languageDraft, setLanguageDraft] = useState<OutputLanguage | null>(
    null,
  );
  const [scheduleHourDraft, setScheduleHourDraft] = useState<number | null>(
    null,
  );
  const [savedNotice, setSavedNotice] = useState(false);
  const [triggerOpen, setTriggerOpen] = useState(false);

  const isNotConfiguredYet =
    error instanceof ApiError && error.status === 404;

  const niche = nicheDraft ?? settings?.niche ?? "AI & Software Engineering";
  const positioning =
    positioningDraft ??
    settings?.user_positioning ??
    "Pragmatic Senior Backend Engineer, skeptical of AI hype, focuses on real architecture and cost efficiency";
  const language: OutputLanguage = languageDraft ?? settings?.language ?? "id";
  const scheduleHour = scheduleHourDraft ?? settings?.schedule_hour ?? 6;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSavedNotice(false);
    await updateSettings.mutateAsync({
      niche,
      user_positioning: positioning,
      language,
      schedule_hour: Number(scheduleHour),
    });
    setSavedNotice(true);
  };

  return (
    <>
      <div className="max-w-2xl space-y-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Creator positioning
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Define your default niche, persona, and output language so every AI
            synthesis matches your voice.
          </p>
        </div>

        {isNotConfiguredYet && (
          <p
            role="status"
            className="text-xs text-muted-foreground bg-card border border-border rounded-[10px] px-4 py-3"
          >
            Your creator positioning is not saved yet. Review the defaults
            below and save to personalize future reports.
          </p>
        )}

        {error && !isNotConfiguredYet && (
          <ErrorState
            title="Could not load settings"
            message={
              error instanceof Error
                ? error.message
                : "Unexpected error fetching settings."
            }
            onRetry={() => void refetch()}
          />
        )}

        <form
          onSubmit={handleSubmit}
          className="bg-card rounded-2xl border border-border p-6 space-y-5"
        >
          {isPending ? (
            <div className="space-y-5">
              <div className="space-y-2">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-11 w-full rounded-[10px]" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-3.5 w-44" />
                <Skeleton className="h-28 w-full rounded-[10px]" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-10 w-72 rounded-lg" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-3.5 w-36" />
                <Skeleton className="h-11 w-32 rounded-[10px]" />
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="settings-niche">Target Niche</Label>
                <Input
                  id="settings-niche"
                  type="text"
                  required
                  value={niche}
                  onChange={(e) => {
                    setSavedNotice(false);
                    setNicheDraft(e.target.value);
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="settings-positioning">
                  Creator Positioning &amp; Persona
                </Label>
                <Textarea
                  id="settings-positioning"
                  rows={4}
                  required
                  value={positioning}
                  onChange={(e) => {
                    setSavedNotice(false);
                    setPositioningDraft(e.target.value);
                  }}
                  className="resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-foreground block">
                  Default Output Language
                </span>
                <div
                  role="radiogroup"
                  aria-label="Default output language"
                  className="grid grid-cols-2 gap-2 max-w-sm"
                >
                  {(
                    [
                      { value: "id", label: "Bahasa Indonesia" },
                      { value: "en", label: "English" },
                    ] as const
                  ).map((opt) => {
                    const active = language === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => {
                          setSavedNotice(false);
                          setLanguageDraft(opt.value);
                        }}
                        className={`h-10 rounded-lg border text-xs font-semibold transition-colors ${active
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

              <div className="space-y-1.5">
                <Label htmlFor="settings-schedule-hour">
                  Daily Schedule Hour (0 to 23)
                </Label>
                <Input
                  id="settings-schedule-hour"
                  type="number"
                  min={0}
                  max={23}
                  required
                  value={scheduleHour}
                  onChange={(e) => {
                    setSavedNotice(false);
                    setScheduleHourDraft(Number(e.target.value));
                  }}
                  className="w-32 font-mono tabular-nums"
                />
              </div>

              {updateSettings.error && (
                <p
                  role="alert"
                  className="text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 rounded-[10px] px-3 py-2.5"
                >
                  {updateSettings.error instanceof ApiError
                    ? updateSettings.error.message
                    : "Failed to save positioning."}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between pt-2 gap-3">
                <div className="flex items-center gap-3">
                  {savedNotice && (
                    <>
                      <span
                        role="status"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400"
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                        <span>Positioning saved</span>
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setTriggerOpen(true)}
                      >
                        Run research now
                      </Button>
                    </>
                  )}
                </div>
                <Button type="submit" disabled={updateSettings.isPending}>
                  {updateSettings.isPending && (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  )}
                  <span>Save positioning</span>
                </Button>
              </div>
            </>
          )}
        </form>
      </div>

      <TriggerResearchModal
        open={triggerOpen}
        onClose={() => setTriggerOpen(false)}
        defaultNiche={niche}
        defaultPositioning={positioning}
        defaultLanguage={language}
        onSuccess={() => {
          router.push("/ideas?fresh=1");
        }}
      />
    </>
  );
}
