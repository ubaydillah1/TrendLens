import { apiFetch } from "@/lib/api";
import type {
  AdminUsageSummary,
  AdminUserItem,
  CreateUserRequest,
  CreateUserResponse,
} from "../types/admin.types";

export const adminApi = {
  listUsers: () => apiFetch<AdminUserItem[]>("/admin/users"),
  getUsage: () => apiFetch<AdminUsageSummary>("/admin/usage"),
  createUser: (payload: CreateUserRequest) =>
    apiFetch<CreateUserResponse>("/admin/users", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
