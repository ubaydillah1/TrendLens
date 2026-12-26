# go-be (TrendLens Core Backend)

Golang + Gin + GORM core backend service handling authentication (HttpOnly JWT cookies), creator positioning settings, and research report persistence.

## Setup & Run

1. Configure `go-be/.env`:
   ```env
   PORT=8080
   DATABASE_URL=postgres://postgres:postgres@localhost:5432/trendlens_core?sslmode=disable
   PY_BE_URL=http://localhost:8001
   JWT_SECRET=change_me
   COOKIE_SECURE=false
   ```
2. Run database migrations:
   ```bash
   make migrate-up
   ```
3. Start the server:
   ```bash
   go run main.go
   ```

## Swagger UI

* Swagger UI: `http://localhost:8080/swagger/index.html`
* Regenerate docs after changing handler annotations:
  ```bash
  swag init
  ```

## API Endpoints (`/api/v1`)

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/ping` | Public | Health & DB status check |
| `POST` | `/api/v1/auth/register` | Public | Register a new user |
| `POST` | `/api/v1/auth/login` | Public | Login & set `access_token` HttpOnly cookie |
| `POST` | `/api/v1/auth/logout` | Public | Clear `access_token` cookie |
| `GET` | `/api/v1/me` | Cookie | Get current user profile & settings |
| `GET` | `/api/v1/settings` | Cookie | Get creator positioning settings |
| `PUT` | `/api/v1/settings` | Cookie | Create/update creator positioning settings |
| `POST` | `/api/v1/research/trigger` | Cookie | Trigger AI research via `py-be` and save report |
| `GET` | `/api/v1/research/latest` | Cookie | Get latest research report |
| `GET` | `/api/v1/research/history` | Cookie | List paginated research reports (`limit`, `offset`) |
| `GET` | `/api/v1/research/:id` | Cookie | Get specific research report by UUID |

## Testing

```bash
# Unit tests
go test -cover ./...

# Unit + PostgreSQL integration tests
go test -tags=integration -v -cover ./...
```
