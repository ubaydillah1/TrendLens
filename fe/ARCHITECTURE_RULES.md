# 📐 Strict Architecture & Best Practices: `fe` (Next.js + TanStack Query + shadcn/ui)

This document defines the **architectural rules, folder structure, Server/Client Component boundaries, hydration safety rules, and separation of concerns** for the `fe/` frontend application. All new features and components **must adhere strictly** to these guidelines.

---

## 1. 📂 Feature-Based Directory Structure

The `app/` directory is strictly for **routing, layouts, loading/error boundaries, and thin page entry points**. Domain logic, API calls, TanStack Query hooks, and feature-specific UI live inside `features/`.

```text
fe/
├── app/                              # Next.js App Router (Routing & Layouts ONLY)
│   ├── layout.tsx                    # Root layout (Fonts + <Providers>)
│   ├── globals.css                   # Tailwind v4 & shadcn/ui CSS variables
│   └── page.tsx                      # Thin route entry -> renders feature views
│
├── components/                       # Truly global, domain-agnostic components
│   ├── providers.tsx                 # Client boundary for QueryClientProvider
│   ├── ui/                           # shadcn/ui primitives (Button, Card, Input, etc.)
│   └── common/                       # Shared layout/chrome (AppShell, EmptyState, etc.)
│
├── features/                         # Domain-isolated feature modules
│   ├── auth/
│   │   ├── api/                      # Raw fetch functions (auth.api.ts)
│   │   ├── queries/                  # TanStack Query hooks & query keys
│   │   ├── components/               # LoginForm, RegisterForm, etc.
│   │   ├── types/                    # Feature-specific TypeScript types
│   │   └── index.ts                  # Public barrel export for this feature
│   ├── research/                     # Research overview, ideas, history, drawer
│   └── settings/                     # Creator positioning & schedule settings
│
├── hooks/                            # Global domain-agnostic hooks (useDebounce, etc.)
├── lib/                              # Global utilities (api.ts, utils.ts cn helper)
├── types/                            # Global shared TypeScript contracts
├── components.json                   # shadcn/ui configuration
└── ARCHITECTURE_RULES.md             # This specification file
```

---

## 2. 🧱 Separation of Concerns & Boundary Rules

1. **Keep `app/**/page.tsx` thin:**
   - Pages should only handle route params, metadata, server-side auth/data composition, and render a feature component.
   - Never put `fetch()`, TanStack Query hooks, or complex `useState` logic directly inside `app/**/page.tsx`.
2. **Layering inside every feature:**
   - **`api/*.api.ts`**: Pure async functions calling `apiFetch<T>(...)` from `@/lib/api`. No React hooks, no UI.
   - **`queries/*.ts`**: TanStack Query `useQuery` / `useMutation` hooks + a **Query Keys Factory** (e.g., `researchKeys.latest()`).
   - **`components/*.tsx`**: Presentational & interactive UI consuming `queries/` or props. Never call `fetch()` directly in a component.
3. **Strict Feature Isolation:**
   - Features **may import** from `@/components/ui`, `@/components/common`, `@/lib`, `@/hooks`, and `@/types`.
   - Features **must NOT import internals** of another feature. Only import from another feature's public `index.ts` barrel when genuinely needed, or lift shared code to `components/common/` or `types/`.

---

## 3. ⚡ Server Components vs. Client Components (`"use client"`)

Next.js App Router defaults every file to a **React Server Component (RSC)**. Server Components ship **zero client JS** and cannot trigger hydration mismatches.

### When to keep a Server Component (default — NO `"use client"`):
- Layouts, static shells, headings, marketing/read surfaces, and metadata.
- Initial server-side data fetching or reading request headers/cookies on the server.

### When `"use client"` is REQUIRED:
- React hooks: `useState`, `useEffect`, `useRef`, `useReducer`, `useContext`.
- TanStack Query hooks (`useQuery`, `useMutation`) and interactive event handlers (`onClick`, `onChange`, `onSubmit`).
- Browser-only APIs (`window`, `document`, `localStorage`, `matchMedia`).

### Mandatory `"use client"` Rules:
1. **Push `"use client"` to the leaves:** Never slap `"use client"` on `layout.tsx` or an entire `page.tsx` just because one button or search input needs state. Extract only the interactive part into a small Client Component.
2. **Composition (`children` pattern):** You can pass Server Components *as `children`* into a Client Component wrapper (like `<Providers>{children}</Providers>`) without turning those children into Client Components.
3. **Serializable Props Only:** Props passed from a Server Component to a Client Component must be JSON-serializable (no functions, class instances, `Date` objects, or `Map`/`Set`—convert dates to ISO strings).

---

## 4. 💧 Preventing React / Next.js Hydration Mismatches

A hydration mismatch happens when the server-rendered HTML differs from the client's first render. **Never ignore hydration warnings.**

### Common Culprits & Required Fixes:

1. **Browser APIs (`window`, `localStorage`, `navigator`, `innerWidth`):**
   - ❌ **Forbidden during render:** `const theme = localStorage.getItem("theme")`
   - ✅ **Required:** Initialize with a deterministic default matching SSR, then sync in `useEffect` (two-pass mount), or use `dynamic(..., { ssr: false })` for browser-only widgets.

2. **Dates, Timestamps & Locales (`new Date()`, `.toLocaleDateString()`):**
   - ❌ **Forbidden during render:** `{new Date().toLocaleTimeString()}` (server UTC vs. client local timezone/locale will mismatch).
   - ✅ **Required:** Format timestamps inside `useEffect` after mount, or pass pre-formatted UTC/ISO strings from the server.

3. **Non-Deterministic Values (`Math.random()`, `crypto.randomUUID()`):**
   - ❌ **Forbidden during render:** Generating random IDs or keys inline during JSX render.
   - ✅ **Required:** Use React's `useId()` hook for accessible IDs, or generate random values inside `useEffect` / event handlers.

4. **Invalid HTML Nesting (Browser Auto-Correction):**
   - ❌ **Forbidden:** `<div>` inside `<p>`, `<p>` inside `<p>`, `<button>` inside `<button>`, `<a>` inside `<a>`, or `<tr>` directly inside `<table>` without `<tbody>`.
   - Browsers auto-repair invalid HTML before React hydrates, causing node mismatches.

5. **`suppressHydrationWarning` Policy:**
   - **REQUIRED on root document nodes (`<html>` and `<body>` in `app/layout.tsx`):** Always include `suppressHydrationWarning` on `<html>` and `<body>` to prevent false hydration warnings caused by browser extensions injecting attributes (e.g., `__processed_<uuid>__`, `cz-shortcut-listen`, Grammarly/password managers) before React hydrates. Because React's `suppressHydrationWarning` is shallow (one level only), child components remain fully checked.
   - **Allowed on single leaf elements** only when an external factor (e.g., a browser-formatted timestamp) intentionally differs.
   - **FORBIDDEN on feature/container components:** Never add `suppressHydrationWarning` to app containers or UI sections to hide real SSR/client mismatches.

---

## 5. 🔄 TanStack Query & State Rules

- **Server State vs. UI State:**
  - All backend data (`users`, `creator_settings`, `research_reports`, `content_ideas`) belongs in **TanStack Query**, never duplicated in `useEffect` + `useState`.
  - Ephemeral UI state (modal open, search input, active tab) belongs in local `useState` or URL search params.
- **Auth & Cookies:**
  - `go-be` uses `HttpOnly` cookies (`access_token`). Always use `apiFetch` (`credentials: "include"`).
  - Do not retry `401` or `404` responses in `useQuery` (`retry` check on `ApiError.status`).
- **Centralized Query Keys:**
  - Always define a query key factory per feature so mutations (`invalidateQueries`) stay predictable and typo-free.

---

## 6. 🎨 UI & Anti-Slop Design Standards

- Use `shadcn/ui` primitives in `components/ui/` and Tailwind CSS variables in `app/globals.css`.
- Follow [.agents/skills/antislop/SKILL.md](../.agents/skills/antislop/SKILL.md) and [.agents/skills/landing-page-design/SKILL.md](../.agents/skills/landing-page-design/SKILL.md) for visual craft, hierarchy, typography (`tabular-nums` for numbers), and avoiding generic AI templates.

---

## 7. ⚡ Performance, Instant Navigation & Streaming Rules

Never block route or tab transitions waiting for slow network requests. The UI must **navigate immediately and show a skeleton**, never freeze on click.

1. **Instant Route Transitions (`loading.tsx` & `<Suspense>`):**
   - Any route segment with `async` Server Component data fetching **must** define a sibling `loading.tsx` (or wrap slow data components in `<Suspense fallback={<Skeleton />}>`) so Next.js streams the shell immediately instead of blocking navigation.
2. **Client-Side Dashboard Caching (TanStack Query):**
   - For authenticated dashboard tabs, render the shell immediately and show a skeleton on `isPending` while `useQuery` loads.
   - Set sensible `staleTime` (e.g. `60s`), use `placeholderData: keepPreviousData` for paginated/filtered views, and prefetch on hover/intent (`queryClient.prefetchQuery`) when appropriate.
3. **Eliminate Request Waterfalls:**
   - Never `await` independent requests sequentially; run them in parallel with `Promise.all(...)` on the server or parallel `useQuery` calls on the client.
4. **Use `<Link>` for Internal Navigation:**
   - Always use Next.js `<Link href="...">` (not `router.push` on static links) so Next.js automatically prefetches route chunks in the background.
5. **Lazy-Load Heavy Client Widgets:**
   - Use `next/dynamic` for heavy charts, rich editors, or drawers that aren't needed on initial paint.

