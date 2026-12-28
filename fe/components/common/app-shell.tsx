"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FileText,
  Flame,
  History,
  LayoutGrid,
  LogOut,
  Menu,
  Plus,
  Search,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { ErrorState } from "@/components/common/state-blocks";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLogout, useMe } from "@/features/auth";
import { TriggerResearchModal } from "@/features/research/components/trigger-research-modal";
import { useSettings } from "@/features/settings";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";

const USER_NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutGrid },
  { href: "/ideas", label: "Content Ideas", icon: FileText },
  { href: "/history", label: "History", icon: History },
  { href: "/settings", label: "Positioning", icon: SlidersHorizontal },
];

const ADMIN_NAV_ITEM = {
  href: "/admin",
  label: "Admin Panel",
  icon: Users,
};

interface AppShellProps {
  children: ReactNode;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  searchPlaceholder?: string;
}

export function AppShell({
  children,
  searchQuery = "",
  onSearchChange,
  searchPlaceholder = "Search ideas, hooks, topics...",
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: user, isPending: mePending, error: meError, refetch } = useMe();
  const { data: settings } = useSettings(Boolean(user));
  const logout = useLogout();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [triggerOpen, setTriggerOpen] = useState(false);

  useEffect(() => {
    if (meError instanceof ApiError && meError.status === 401) {
      router.replace("/login");
    }
  }, [meError, router]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const handleLogout = async () => {
    await logout.mutateAsync();
    router.push("/login");
  };

  if (mePending) {
    return (
      <div className="min-h-screen bg-[#F4F4F5] flex">
        <aside className="hidden md:flex md:w-60 md:flex-col bg-white border-r border-[#E4E4E7] px-4 py-5 justify-between shrink-0">
          <div className="space-y-7">
            <div className="flex items-center gap-2.5 px-2">
              <Skeleton className="h-8 w-8 rounded-lg" />
              <Skeleton className="h-4 w-24" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-10 w-full rounded-[10px]" />
              <Skeleton className="h-10 w-full rounded-[10px]" />
              <Skeleton className="h-10 w-full rounded-[10px]" />
              <Skeleton className="h-10 w-full rounded-[10px]" />
            </div>
          </div>
          <Skeleton className="h-40 w-full rounded-2xl" />
        </aside>
        <div className="flex-1 flex flex-col min-w-0">
          <div className="h-16 px-4 md:px-7 bg-white border-b border-[#E4E4E7] flex items-center justify-between gap-4">
            <Skeleton className="h-10 w-64 rounded-[10px]" />
            <div className="flex items-center gap-2.5">
              <Skeleton className="h-10 w-10 rounded-lg" />
              <Skeleton className="h-10 w-32 rounded-lg hidden sm:block" />
              <Skeleton className="h-10 w-28 rounded-lg" />
            </div>
          </div>
          <div className="p-5 md:p-7 space-y-5 max-w-[1440px] w-full mx-auto">
            <Skeleton className="h-8 w-48" />
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="bg-white rounded-2xl border border-[#E4E4E7] p-5 flex items-center justify-between"
                >
                  <div className="space-y-2">
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton className="h-8 w-14" />
                  </div>
                  <Skeleton className="h-10 w-10 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (meError && !(meError instanceof ApiError && meError.status === 401)) {
    return (
      <div className="min-h-screen bg-[#F4F4F5] flex items-center justify-center p-6">
        <div className="max-w-md w-full">
          <ErrorState
            title="Cannot reach TrendLens API"
            message={
              meError instanceof Error
                ? meError.message
                : "Please check that go-be is running on localhost:8080."
            }
            onRetry={() => void refetch()}
          />
        </div>
      </div>
    );
  }

  if (!user) return null;

  const initials =
    user.name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "TL";

  const navItems =
    user.role === "admin"
      ? [ADMIN_NAV_ITEM, ...USER_NAV_ITEMS]
      : USER_NAV_ITEMS;

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full">
      <div className="space-y-7">
        <Link
          href="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-2.5 px-2"
        >
          <div className="h-8 w-8 rounded-lg bg-[#F05223] flex items-center justify-center text-white shrink-0">
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="6" />
              <path d="M16 16l4 4" strokeLinecap="round" />
            </svg>
          </div>
          <span className="font-semibold text-[15px] tracking-tight text-[#0D0D0F]">
            TrendLens
          </span>
        </Link>

        <nav aria-label="Main navigation" className="space-y-1">
          {navItems.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  "relative flex items-center gap-3 px-3 py-2.5 min-h-11 rounded-[10px] text-[13px] transition-colors",
                  active
                    ? "font-semibold text-[#0D0D0F] bg-[#F4F4F5]"
                    : "font-medium text-zinc-600 hover:text-[#0D0D0F] hover:bg-zinc-50",
                )}
              >
                {active && (
                  <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-[#0D0D0F]" />
                )}
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-[#0D0D0F]" : "text-zinc-500",
                  )}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="rounded-2xl bg-[#0D0D0F] text-white p-4 space-y-3.5">
        <div className="h-9 w-9 rounded-lg bg-[#F05223] flex items-center justify-center">
          <Flame className="h-4 w-4 text-white" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <p className="text-[13px] font-semibold leading-tight">
            Daily Research
          </p>
          <p className="text-xs text-zinc-300 leading-relaxed">
            Synthesize Hacker News and YouTube hooks into 10 tailored ideas.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            setTriggerOpen(true);
          }}
          className="w-full min-h-11 rounded-lg bg-white text-[#0D0D0F] text-xs font-semibold py-2 px-3 hover:bg-zinc-100 transition-colors"
        >
          Run research
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F4F5] text-[#0D0D0F] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-60 md:flex-col bg-white border-r border-[#E4E4E7] px-4 py-5 sticky top-0 h-screen shrink-0">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-black/35 flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="w-72 max-w-[85vw] bg-white h-full p-5 border-r border-[#E4E4E7] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="h-11 w-11 rounded-lg border border-[#E4E4E7] flex items-center justify-center text-zinc-600"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 min-h-0">{sidebarContent}</div>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 md:px-7 flex items-center justify-between gap-3 border-b border-[#E4E4E7] bg-white sticky top-0 z-20">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden h-11 w-11 rounded-lg border border-[#E4E4E7] bg-white flex items-center justify-center text-[#0D0D0F] shrink-0"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>

            {onSearchChange ? (
              <div className="relative flex-1 max-w-sm">
                <Search
                  className="h-4 w-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Search ideas"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full h-10 pl-9 pr-3 rounded-[10px] bg-[#F4F4F5] border border-transparent focus:border-[#0D0D0F] focus:bg-white text-xs text-[#0D0D0F] placeholder:text-zinc-500 outline-none transition-colors"
                />
              </div>
            ) : (
              <div />
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/settings"
              aria-label="Positioning settings"
              className="h-10 w-10 rounded-lg border border-[#E4E4E7] bg-white flex items-center justify-center text-zinc-700 hover:text-[#0D0D0F] hover:border-zinc-300 transition-colors"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            </Link>

            <div className="hidden sm:flex items-center gap-2.5 pl-1.5 pr-2 py-1 rounded-lg border border-[#E4E4E7] bg-white">
              <div className="h-7 w-7 rounded-md bg-[#0D0D0F] text-white text-[11px] font-semibold flex items-center justify-center">
                {initials}
              </div>
              <div className="leading-tight pr-1">
                <p className="text-xs font-semibold text-[#0D0D0F]">
                  {user.name}
                </p>
                <p className="text-[10px] text-zinc-600 capitalize">
                  {user.role}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign out"
                className="h-8 w-8 rounded-md flex items-center justify-center text-zinc-600 hover:text-[#0D0D0F] hover:bg-zinc-100 transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <Button
              type="button"
              size="default"
              onClick={() => setTriggerOpen(true)}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New research</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 p-5 md:p-7 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      <TriggerResearchModal
        open={triggerOpen}
        onClose={() => setTriggerOpen(false)}
        defaultNiche={settings?.niche}
        defaultPositioning={settings?.user_positioning}
        onSuccess={() => {
          if (pathname !== "/" && pathname !== "/ideas") {
            router.push("/");
          }
        }}
      />
    </div>
  );
}
