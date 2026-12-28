"use client";

import { Check, Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { AppShell } from "@/components/common/app-shell";
import { ErrorState } from "@/components/common/state-blocks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api";
import { useSettings, useUpdateSettings } from "../queries/use-settings";

export function PositioningSettingsView() {
  const { data: settings, isPending, error, refetch } = useSettings();
  const updateSettings = useUpdateSettings();

  const [nicheDraft, setNicheDraft] = useState<string | null>(null);
  const [positioningDraft, setPositioningDraft] = useState<string | null>(null);
  const [scheduleHourDraft, setScheduleHourDraft] = useState<number | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const isNotConfiguredYet =
    error instanceof ApiError && error.status === 404;

  const niche =
    nicheDraft ?? settings?.niche ?? "AI & Software Engineering";
  const positioning =
    positioningDraft ??
    settings?.user_positioning ??
    "Pragmatic Senior Backend Engineer, skeptical of AI hype, focuses on real architecture and cost efficiency";
  const scheduleHour = scheduleHourDraft ?? settings?.schedule_hour ?? 6;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSavedNotice(false);
    await updateSettings.mutateAsync({
      niche,
      user_positioning: positioning,
      schedule_hour: Number(scheduleHour),
    });
    setSavedNotice(true);
  };

  return (
    <AppShell>
      <div className="max-w-2xl space-y-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0D0D0F]">
            Creator positioning
          </h1>
          <p className="text-xs text-zinc-600 mt-1">
            Define your niche and persona so every AI synthesis matches your
            voice.
          </p>
        </div>

        {isNotConfiguredYet && (
          <p
            role="status"
            className="text-xs text-zinc-700 bg-white border border-[#E4E4E7] rounded-[10px] px-4 py-3"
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
          className="bg-white rounded-2xl border border-[#E4E4E7] p-6 space-y-5"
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
                <Skeleton className="h-3.5 w-36" />
                <Skeleton className="h-11 w-32 rounded-[10px]" />
              </div>
              <div className="flex justify-end pt-2">
                <Skeleton className="h-10 w-36 rounded-lg" />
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
                  className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-[10px] px-3 py-2.5"
                >
                  {updateSettings.error instanceof ApiError
                    ? updateSettings.error.message
                    : "Failed to save positioning."}
                </p>
              )}

              <div className="flex items-center justify-between pt-2 gap-3">
                <div>
                  {savedNotice && (
                    <span
                      role="status"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700"
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>Positioning saved</span>
                    </span>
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
    </AppShell>
  );
}
