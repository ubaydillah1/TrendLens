# 🤖 TrendLens Agent Workspace Rules

These guidelines govern how AI agents operate within the `trendlens` repository.

---

## 1. 🏗️ Repository Architecture
* **`go-be/`**: Core backend service built with Golang & Gin. Responsible for Auth, user management, scheduling, and client APIs.
* **`py-be/`**: AI Agent service built with FastAPI, LangGraph, and Alembic. Responsible for intelligent research, trend analysis, and synthesis.
* **`fe/`**: Frontend web application built with Next.js (App Router), TypeScript, TanStack Query, and shadcn/ui.
* **`fastapi/` & `Golang-Learn/`**: Ignored legacy/playground directories. Never modify or commit code into these folders.

---

## 2. 📜 Standards & Guidelines Reference
* **Git Standards:** Follow all rules in [.agents/git-standards.md](git-standards.md).
* **Code Documentation & Comments:** Follow professional standards in [.agents/code-standards.md](code-standards.md).
* **Python Backend Architecture:** Follow strict rules in [py-be/ARCHITECTURE_RULES.md](../py-be/ARCHITECTURE_RULES.md).
* **Frontend Architecture & Best Practices:** Follow strict rules in [fe/ARCHITECTURE_RULES.md](../fe/ARCHITECTURE_RULES.md) and UI/design skills in [.agents/skills/antislop/SKILL.md](skills/antislop/SKILL.md), [.agents/skills/landing-page-design/SKILL.md](skills/landing-page-design/SKILL.md), and [.agents/skills/figma-designer/SKILL.md](skills/figma-designer/SKILL.md).

---

## 3. ⚠️ Safety & Operational Constraints
* **Never Run Dev Servers in Background:** Never execute commands like `pnpm run dev`, `npm run dev`, or long-running development servers unless explicitly requested by the user.
* **Separation of Concerns:** Keep business logic inside services, routing inside endpoints, and AI reasoning inside agent graphs.
* **Migrations:** Never alter database schemas directly; always use migration tools (Alembic for `py-be`, `golang-migrate` for `go-be`).
