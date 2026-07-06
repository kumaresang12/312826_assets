# Healthchecks — code-analyser-repo-fz2kk5sj

**1 healthcheck routes** detected by path convention (`/health`, `/healthz`, `/ready`, `/livez`, `/status`, `/ping`, plus the `api/<healthcheck>` / `_internal/<healthcheck>` variants).

The `Auth` column flags routes that REQUIRE authentication — an anti-pattern for orchestrator probes, which typically can't carry credentials. If a healthcheck requires auth, the platform usually needs a separate `/_internal/health` route mounted without auth.

| Method | Path | Handler | Framework | Auth |
|---|---|---|---|---|
| `GET` | [`/api/health`](../reference/routes/get__api_health.md) | `app.py::health` | fastapi | _unknown_ |

