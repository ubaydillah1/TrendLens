# py-be (TrendLens AI Research Service)

FastAPI + LangGraph AI service that ingests breaking engineering news, plans targeted YouTube searches, extracts viral hooks, and synthesizes structured content ideas.

## Setup & Run

1. Configure `py-be/.env`:
   ```env
   PORT=8001
   DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5432/trendlens_ai
   OPENAI_API_KEY=your_openai_api_key_here
   ```
2. Install dependencies and start the dev server:
   ```bash
   uv sync
   uv run fastapi dev main.py --port 8001
   ```

## Swagger UI

* Swagger UI: `http://localhost:8001/docs`
* ReDoc: `http://localhost:8001/redoc`
