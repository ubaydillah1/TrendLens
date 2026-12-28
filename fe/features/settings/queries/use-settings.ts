"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authKeys } from "@/features/auth";
import { ApiError } from "@/lib/api";
import { settingsApi } from "../api/settings.api";
import type { UpdateCreatorSettingsRequest } from "../types/settings.types";

export const settingsKeys = {
  all: ["settings"] as const,
  detail: () => [...settingsKeys.all, "detail"] as const,
};

export function useSettings(enabled = true) {
  return useQuery({
    queryKey: settingsKeys.detail(),
    queryFn: settingsApi.getSettings,
    enabled,
    staleTime: 60 * 1000,
    retry: (failureCount, err) => {
      if (
        err instanceof ApiError &&
        (err.status === 404 || err.status === 401)
      ) {
        return false;
      }
      return failureCount < 1;
    },
  });
}

export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateCreatorSettingsRequest) =>
      settingsApi.updateSettings(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: settingsKeys.all });
      void qc.invalidateQueries({ queryKey: authKeys.me() });
    },
  });
}
