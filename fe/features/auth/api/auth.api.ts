import { apiFetch } from "@/lib/api";
import type { AuthResponse, LoginRequest, User } from "../types/auth.types";

export const authApi = {
  getMe: () => apiFetch<User>("/me"),
  login: (payload: LoginRequest) =>
    apiFetch<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  logout: () =>
    apiFetch<{ message: string }>("/auth/logout", {
      method: "POST",
    }),
};
