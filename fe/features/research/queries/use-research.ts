"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { researchApi } from "../api/research.api";
import type { ResearchTriggerRequest } from "../types/research.types";

export const researchKeys = {
  all: ["research"] as const,
  latest: () => [...researchKeys.all, "latest"] as const,
  history: (limit: number, offset: number) =>
    [...researchKeys.all, "history", limit, offset] as const,
  detail: (id: string) => [...researchKeys.all, "detail", id] as const,
  ideas: (limit: number, offset: number) =>
    [...researchKeys.all, "ideas", limit, offset] as const,
};

export function useLatestReport(enabled = true) {
  return useQuery({
    queryKey: researchKeys.latest(),
    queryFn: researchApi.getLatestReport,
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

export function useReportHistory(limit = 10, offset = 0, enabled = true) {
  return useQuery({
    queryKey: researchKeys.history(limit, offset),
    queryFn: () => researchApi.getReportHistory(limit, offset),
    enabled,
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
  });
}

export function useReportById(id: string) {
  return useQuery({
    queryKey: researchKeys.detail(id),
    queryFn: () => researchApi.getReportById(id),
    enabled: Boolean(id),
    staleTime: 60 * 1000,
  });
}

export function useAllIdeas(limit = 50, offset = 0, enabled = true) {
  return useQuery({
    queryKey: researchKeys.ideas(limit, offset),
    queryFn: () => researchApi.getAllIdeas(limit, offset),
    enabled,
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
  });
}

export function useTriggerResearch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ResearchTriggerRequest = {}) =>
      researchApi.triggerResearch(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: researchKeys.all });
    },
  });
}
