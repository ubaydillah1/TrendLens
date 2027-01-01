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
  Search,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { ErrorState } from "@/components/common/state-blocks";
import { ThemeToggle } from "@/components/common/theme-toggle";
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

interface DashboardSearchContextValue {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
}

const DashboardSearchContext = createContext<DashboardSearchContextValue>({
  searchQuery: "",
  setSearchQuery: () => { },
});

export function useDashboardSearch() {
  return useContext(DashboardSearchContext);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: user, isPending: mePending, error: meError, refetch } = useMe();
  const isAdmin = user?.role === "admin";
  const { data: settings } = useSettings(Boolean(user) && !isAdmin);
  const logout = useLogout();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [triggerOpen, setTriggerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const showSearch = !isAdmin && (pathname === "/" || pathname === "/ideas");

  useEffect(() => {
    if (meError instanceof ApiError && meError.status === 401) {
      router.replace("/login");
    }
  }, [meError, router]);

  useEffect(() => {
    if (isAdmin && !pathname.startsWith("/admin")) {
      router.replace("/admin");
    }
  }, [isAdmin, pathname, router]);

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

  if (meError && !(meError instanceof ApiError && meError.status === 401)) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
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

  const initials =
    user?.name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "TL";

  const navItems = isAdmin ? [ADMIN_NAV_ITEM] : USER_NAV_ITEMS;

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full">
      <div className="space-y-7">
        <Link
          href={isAdmin ? "/admin" : "/"}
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
          <span className="font-semibold text-[15px] tracking-tight text-foreground">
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
                onClick={() => {
                  setMobileMenuOpen(false);
                  setSearchQuery("");
                }}
                className={cn(
                  "relative flex items-center gap-3 px-3 py-2.5 min-h-11 rounded-[10px] text-[13px] transition-colors",
                  active
                    ? "font-semibold text-foreground bg-secondary"
                    : "font-medium text-muted-foreground hover:text-foreground hover:bg-secondary/60",
                )}
              >
                {active && (
                  <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-foreground" />
                )}
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-foreground" : "text-muted-foreground",
                  )}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {!isAdmin && !pathname.startsWith("/admin") && (
        <div className="rounded-2xl bg-[#0D0D0F] dark:bg-zinc-900 dark:border dark:border-border text-white p-4 space-y-3.5">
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
      )}
    </div>
  );

  return (
    <DashboardSearchContext.Provider value={{ searchQuery, setSearchQuery }}>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex md:w-60 md:flex-col bg-card border-r border-border px-4 py-5 sticky top-0 h-screen shrink-0">
          {sidebarContent}
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-50 md:hidden bg-black/50 flex"
            onClick={() => setMobileMenuOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
              className="w-72 max-w-[85vw] bg-card h-full p-5 border-r border-border flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-end mb-2">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="h-11 w-11 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:text-foreground"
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
          <header className="h-16 px-4 md:px-7 flex items-center justify-between gap-3 border-b border-border bg-card sticky top-0 z-20">
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="md:hidden h-11 w-11 rounded-lg border border-border bg-card flex items-center justify-center text-foreground shrink-0"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </button>

              {showSearch ? (
                <div className="relative flex-1 max-w-sm">
                  <Search
                    className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    aria-label="Search ideas"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search ideas, hooks, topics..."
                    className="w-full h-10 pl-9 pr-3 rounded-[10px] bg-secondary border border-transparent focus:border-foreground focus:bg-card text-xs text-foreground placeholder:text-muted-foreground outline-none transition-colors"
                  />
                </div>
              ) : (
                <div />
              )}
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <ThemeToggle />
              {!isAdmin && (
                <Link
                  href="/settings"
                  aria-label="Positioning settings"
                  className="h-10 w-10 rounded-lg border border-border bg-card flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-zinc-300 dark:hover:border-zinc-600 transition-colors"
                >
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}

              {mePending ? (
                <Skeleton className="hidden sm:block h-10 w-32 rounded-lg" />
              ) : user ? (
                <div className="hidden sm:flex items-center gap-2.5 pl-1.5 pr-2 py-1 rounded-lg border border-border bg-card">
                  <div className="h-7 w-7 rounded-md bg-primary text-primary-foreground text-[11px] font-semibold flex items-center justify-center">
                    {initials}
                  </div>
                  <div className="leading-tight pr-1">
                    <p className="text-xs font-semibold text-foreground">
                      {user.name}
                    </p>
                    <p className="text-[10px] text-muted-foreground capitalize">
                      {user.role}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    aria-label="Sign out"
                    className="h-8 w-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : null}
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
          defaultLanguage={settings?.language}
          onSuccess={() => {
            router.push("/ideas?fresh=1");
          }}
        />
      </div>
    </DashboardSearchContext.Provider>
  );
}
