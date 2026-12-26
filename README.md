# 🔍 TrendLens

> **Autonomous AI Content Intelligence & Research Engine**
>
> TrendLens monitors trending short-form content across YouTube, researches real-world technical developments in your specific domain (AI / Software Engineering), and synthesizes them into actionable, high-performing content ideas tailored to your custom creator positioning.

---

## 🏗️ Architecture Overview

TrendLens uses a **Microservices Monorepo** architecture separating core business logic (Golang) from AI reasoning workflows (Python LangGraph):

```mermaid
flowchart LR
    Client([Dashboard / Client]) <--> GoBE["go-be (Golang Gin)\n• Cookie Auth & User Management\n• Creator Positioning Settings\n• Report Persistence\n• Swagger UI (/swagger/index.html)"]

    GoBE -- "Internal REST: POST /api/v1/research/run" --> PyBE["py-be (FastAPI + LangGraph)\n• Tech News Ingestion\n• Query Planner\n• YouTube Viral Trends\n• Cross-Synthesis Engine"]

    subgraph DatabaseLayer ["PostgreSQL 17 Engine"]
        CoreDB[("trendlens_core\n(Managed by Go + golang-migrate)")]
        AIDB[("trendlens_ai\n(Python AI Service)")]
    end

    GoBE <--> CoreDB
    PyBE <--> AIDB
```

---

## 📁 Repository Layout

```
trendlens/
├── .agents/                         # AI Agent operational standards & git commit rules
│   └── git-standards.md             # Conventional commits & atomic boundaries
├── go-be/                           # Core Backend API (Golang, Gin, GORM, Swagger)
│   ├── config/                      # Database connection loader
│   ├── docs/                        # Generated Swagger/OpenAPI specs
│   ├── internal/                    # client, dto, handler, middleware, model, repository, service
│   ├── migrations/                  # SQL migrations (golang-migrate)
│   ├── main.go
│   └── README.md
├── py-be/                           # AI Research Agent Service (FastAPI & LangGraph)
│   ├── app/                         # agents, api, core, models, schemas, services
│   ├── main.py
│   ├── pyproject.toml
│   └── README.md
├── docker/
│   └── postgres/init-databases.sql  # Creates trendlens_core & trendlens_ai
├── compose.yml                      # Local Docker Compose (Postgres + Adminer)
├── .env.example                     # Environment variables reference
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
* [Docker](https://www.docker.com/) (for PostgreSQL & Adminer)
* [Go 1.25+](https://go.dev/) and [`golang-migrate`](https://github.com/golang-migrate/migrate) (for `go-be`)
* [Python 3.14+](https://www.python.org/) and [`uv`](https://github.com/astral-sh/uv) (for `py-be`)

### 1. Start PostgreSQL & Adminer
```bash
docker compose up -d
```
Verify both databases (`trendlens_core` and `trendlens_ai`) exist:
```bash
docker exec -it trendlens_postgres psql -U postgres -c "\l"
```
Adminer is available at `http://localhost:8081`.

### 2. Configure Environment Files
See [.env.example](.env.example) for required variables:
* **`py-be/.env`**: `PORT=8001`, `DATABASE_URL`, `OPENAI_API_KEY`
* **`go-be/.env`**: `PORT=8080`, `DATABASE_URL`, `PY_BE_URL=http://localhost:8001`, `JWT_SECRET`, `COOKIE_SECURE=false`

### 3. Run `py-be` (Python AI Service)
```bash
cd py-be
uv sync
uv run fastapi dev main.py --port 8001
```
Swagger UI: `http://localhost:8001/docs`

### 4. Migrate & Run `go-be` (Golang Core API)
```bash
cd go-be
make migrate-up
go run main.go
```
Swagger UI: `http://localhost:8080/swagger/index.html`

---

## 🧪 Running Tests (`go-be`)

```bash
cd go-be

# Unit tests (no DB required)
go test -cover ./...

# Unit + PostgreSQL integration tests (requires running trendlens_postgres)
go test -tags=integration -v -cover ./...
```

---

## 📜 Development Guidelines & Commit Rules
* **[Git Commit Standards](.agents/git-standards.md):** Conventional Commits (`feat(scope): description`) with atomic boundaries.
* **[Python Architecture Rules](py-be/ARCHITECTURE_RULES.md):** Layer separation & Alembic protocols.

## 📄 License
MIT License.
