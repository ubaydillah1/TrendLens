import { apiFetch } from "@/lib/api";
import type {
  CreatorSettings,
  UpdateCreatorSettingsRequest,
} from "../types/settings.types";

export const settingsApi = {
  getSettings: () => apiFetch<CreatorSettings>("/settings"),
  updateSettings: (payload: UpdateCreatorSettingsRequest) =>
    apiFetch<CreatorSettings>("/settings", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
};
