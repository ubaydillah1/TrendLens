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
