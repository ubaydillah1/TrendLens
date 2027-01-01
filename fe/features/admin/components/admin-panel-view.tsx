"use client";

import Link from "next/link";
import {
  Activity,
  Check,
  Coins,
  Cpu,
  Loader2,
  ShieldAlert,
  UserPlus,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { EmptyState, ErrorState } from "@/components/common/state-blocks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useMe } from "@/features/auth";
import { ApiError } from "@/lib/api";
import { useAdminUsage, useAdminUsers, useCreateUser } from "../queries/use-admin";
import type { UserTokenUsage } from "../types/admin.types";

const DEFAULT_USD_TO_IDR = 16200;

function formatNumber(val: number): string {
  return val.toLocaleString("en-US");
}

function formatUsd(val: number): string {
  if (val === 0) return "$0.00";
  if (val < 0.01) return `$${val.toFixed(5)}`;
  return `$${val.toFixed(4)}`;
}

function formatIdr(usd: number, rate: number): string {
  const idr = usd * rate;
  if (idr === 0) return "Rp 0";
  if (idr < 1) return `Rp ${idr.toFixed(2)}`;
  return `Rp ${Math.round(idr).toLocaleString("id-ID")}`;
}

export function AdminPanelView() {
  const { data: me } = useMe();
  const isAdmin = me?.role === "admin";

  const {
    data: users,
    isPending,
    error,
    refetch,
  } = useAdminUsers(isAdmin);
  const { data: usage, isPending: usagePending } = useAdminUsage(isAdmin);
  const createUser = useCreateUser();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [createdEmail, setCreatedEmail] = useState("");
  const [formError, setFormError] = useState("");
  const [usdToIdrRate, setUsdToIdrRate] = useState<number>(DEFAULT_USD_TO_IDR);

  const usageByUserId = useMemo(() => {
    const map = new Map<string, UserTokenUsage>();
    for (const item of usage?.by_user ?? []) {
      map.set(item.user_id, item);
    }
    return map;
  }, [usage]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    setCreatedEmail("");
    try {
      const res = await createUser.mutateAsync({ name, email, password });
      setCreatedEmail(res.user.email);
      setName("");
      setEmail("");
      setPassword("");
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Failed to create user account.",
      );
    }
  };

  return (
    <>
      {me && !isAdmin ? (
        <div className="max-w-lg mx-auto py-8">
          <EmptyState
            title="Admin access required"
            description="Only administrator accounts can create and manage TrendLens users."
            action={
              <Link
                href="/"
                className="inline-flex items-center justify-center h-10 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition-colors"
              >
                Back to overview
              </Link>
            }
          />
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                Admin panel
              </h1>
              <p className="text-xs text-muted-foreground mt-1">
                Create user accounts and monitor LLM token usage and IDR cost.
              </p>
            </div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="h-9 px-3 rounded-lg bg-card border border-border text-xs font-medium text-foreground inline-flex items-center gap-2">
                <span className="text-muted-foreground">Kurs 1 USD = Rp</span>
                <input
                  type="number"
                  min={1}
                  step={100}
                  aria-label="USD to IDR exchange rate"
                  value={usdToIdrRate}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setUsdToIdrRate(Number.isFinite(next) && next > 0 ? next : DEFAULT_USD_TO_IDR);
                  }}
                  className="w-20 bg-secondary rounded px-1.5 py-0.5 text-xs font-mono tabular-nums text-foreground outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
              <div className="h-9 px-3 rounded-lg bg-card border border-border text-xs font-medium text-foreground inline-flex items-center gap-1.5">
                <ShieldAlert className="h-3.5 w-3.5 text-[#F05223]" aria-hidden="true" />
                <span>Admin role</span>
              </div>
            </div>
          </div>

          {/* Token Usage Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-card rounded-2xl border border-border p-5 flex items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Total tokens used
                </p>
                {usagePending ? (
                  <Skeleton className="h-7 w-24" />
                ) : (
                  <p className="text-2xl font-semibold tracking-tight font-mono tabular-nums text-foreground">
                    {formatNumber(usage?.total_tokens ?? 0)}
                  </p>
                )}
                <p className="text-[11px] font-mono text-muted-foreground tabular-nums">
                  In {formatNumber(usage?.total_prompt_tokens ?? 0)} / Out{" "}
                  {formatNumber(usage?.total_completion_tokens ?? 0)}
                </p>
              </div>
              <div className="h-10 w-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                <Cpu className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>

            <div className="bg-card rounded-2xl border border-border p-5 flex items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Total research runs
                </p>
                {usagePending ? (
                  <Skeleton className="h-7 w-16" />
                ) : (
                  <p className="text-2xl font-semibold tracking-tight font-mono tabular-nums text-foreground">
                    {formatNumber(usage?.total_runs ?? 0)}
                  </p>
                )}
                <p className="text-[11px] text-muted-foreground">
                  Across {users?.length ?? 0} accounts
                </p>
              </div>
              <div className="h-10 w-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                <Activity className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>

            <div className="bg-card rounded-2xl border border-border p-5 flex items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Estimated cost (IDR)
                </p>
                {usagePending ? (
                  <Skeleton className="h-7 w-28" />
                ) : (
                  <p className="text-2xl font-semibold tracking-tight font-mono tabular-nums text-foreground">
                    {formatIdr(usage?.total_estimated_cost_usd ?? 0, usdToIdrRate)}
                  </p>
                )}
                <p className="text-[11px] font-mono text-muted-foreground tabular-nums">
                  {formatUsd(usage?.total_estimated_cost_usd ?? 0)} USD (gpt-4o-mini)
                </p>
              </div>
              <div className="h-10 w-10 rounded-full bg-[#F05223] text-white flex items-center justify-center shrink-0">
                <Coins className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Create User Form */}
            <div className="lg:col-span-5 bg-card rounded-2xl border border-border p-6 space-y-5 h-fit">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    Create user account
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    New accounts are created with the user role.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="admin-create-name">Name</Label>
                  <Input
                    id="admin-create-name"
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Creator name"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="admin-create-email">Email</Label>
                  <Input
                    id="admin-create-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="creator@example.com"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="admin-create-password">Password</Label>
                  <Input
                    id="admin-create-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 6 characters"
                  />
                </div>

                {formError && (
                  <p
                    role="alert"
                    className="text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 rounded-[10px] px-3 py-2.5"
                  >
                    {formError}
                  </p>
                )}

                {createdEmail && (
                  <p
                    role="status"
                    className="text-xs text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/60 rounded-[10px] px-3 py-2.5 flex items-center gap-2"
                  >
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Created user account for {createdEmail}</span>
                  </p>
                )}

                <Button
                  type="submit"
                  disabled={createUser.isPending}
                  className="w-full h-11"
                >
                  {createUser.isPending && (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  )}
                  <span>Create user account</span>
                </Button>
              </form>
            </div>

            {/* Accounts List */}
            <div className="lg:col-span-7 bg-card rounded-2xl border border-border p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  Accounts
                </h2>
                <span className="text-xs font-mono tabular-nums text-muted-foreground">
                  {users?.length ?? 0} total
                </span>
              </div>

              {isPending ? (
                <div className="divide-y divide-border">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="py-3.5 flex items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 flex-1">
                        <Skeleton className="h-4 w-36" />
                        <Skeleton className="h-3 w-48" />
                      </div>
                      <Skeleton className="h-6 w-14 rounded-lg" />
                    </div>
                  ))}
                </div>
              ) : error ? (
                <ErrorState
                  title="Could not load accounts"
                  message={
                    error instanceof Error
                      ? error.message
                      : "Unexpected error fetching accounts."
                  }
                  onRetry={() => void refetch()}
                />
              ) : !users || users.length === 0 ? (
                <EmptyState
                  title="No accounts yet"
                  description="Use the form on the left to create the first user account."
                />
              ) : (
                <div className="divide-y divide-border">
                  {users.map((u) => {
                    const isAdminItem = u.role === "admin";
                    const userUsage = usageByUserId.get(u.id);
                    const tokens = userUsage?.total_tokens ?? 0;
                    const runs = userUsage?.runs_count ?? 0;
                    const costUsd = userUsage?.estimated_cost_usd ?? 0;
                    return (
                      <div
                        key={u.id}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-[13px] font-semibold text-foreground truncate">
                              {u.name}
                            </p>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wide shrink-0 ${
                                isAdminItem
                                  ? "bg-[#F05223]/10 text-[#C2410C] dark:text-[#F05223]"
                                  : "bg-secondary text-muted-foreground"
                              }`}
                            >
                              {u.role}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground truncate">
                            {u.email}
                          </p>
                        </div>

                        <div className="sm:text-right shrink-0 space-y-0.5">
                          <p className="text-xs font-mono tabular-nums font-semibold text-foreground">
                            {formatNumber(tokens)} tokens{" "}
                            <span className="text-muted-foreground font-normal">
                              ({runs} runs)
                            </span>
                          </p>
                          <p className="text-[11px] font-mono tabular-nums text-muted-foreground">
                            {formatIdr(costUsd, usdToIdrRate)} ({formatUsd(costUsd)})
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
