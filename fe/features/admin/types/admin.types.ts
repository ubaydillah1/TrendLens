import type { UserRole } from "@/features/auth";

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface CreateUserRequest {
  name: string;
  email: string;
  password: string;
}

export interface CreateUserResponse {
  message: string;
  user: AdminUserItem;
}

export interface UserTokenUsage {
  user_id: string;
  runs_count: number;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  estimated_cost_usd: number;
}

export interface AdminUsageSummary {
  total_runs: number;
  total_prompt_tokens: number;
  total_completion_tokens: number;
  total_tokens: number;
  total_estimated_cost_usd: number;
  by_user: UserTokenUsage[];
}
