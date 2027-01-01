"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { adminApi } from "../api/admin.api";
import type { CreateUserRequest } from "../types/admin.types";

export const adminKeys = {
  all: ["admin"] as const,
  users: () => [...adminKeys.all, "users"] as const,
  usage: () => [...adminKeys.all, "usage"] as const,
};

export function useAdminUsers(enabled = true) {
  return useQuery({
    queryKey: adminKeys.users(),
    queryFn: adminApi.listUsers,
    enabled,
    staleTime: 60 * 1000,
    retry: (failureCount, err) => {
      if (
        err instanceof ApiError &&
        (err.status === 401 || err.status === 403)
      ) {
        return false;
      }
      return failureCount < 1;
    },
  });
}

export function useAdminUsage(enabled = true) {
  return useQuery({
    queryKey: adminKeys.usage(),
    queryFn: adminApi.getUsage,
    enabled,
    staleTime: 60 * 1000,
    retry: (failureCount, err) => {
      if (
        err instanceof ApiError &&
        (err.status === 401 || err.status === 403)
      ) {
        return false;
      }
      return failureCount < 1;
    },
  });
}

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateUserRequest) => adminApi.createUser(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: adminKeys.users() });
    },
  });
}
