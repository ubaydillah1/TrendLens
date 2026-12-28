import { apiFetch } from "@/lib/api";
import type {
  ResearchReport,
  ResearchTriggerRequest,
} from "../types/research.types";

export const researchApi = {
  getLatestReport: () => apiFetch<ResearchReport>("/research/latest"),
  getReportHistory: (limit = 10, offset = 0) =>
    apiFetch<ResearchReport[]>(
      `/research/history?limit=${limit}&offset=${offset}`,
    ),
  getReportById: (id: string) => apiFetch<ResearchReport>(`/research/${id}`),
  triggerResearch: (payload: ResearchTriggerRequest = {}) =>
    apiFetch<ResearchReport>("/research/trigger", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
