# Sequence flow — `GET` `/api/builds`

_Source: `app.py:379` · Framework: `fastapi` · Handler: `app.py::list_builds`_

> **No sequence diagram emitted for this route.**

no actionable hops for GET /api/builds: all 4 flow step(s) were either render-time noise (decorators, builtins, helpers) or self-calls

A diagram is suppressed when every call edge the upstream extractor found is one of: a render-time *noise* edge (HTTP-verb decorator, Python builtin, FastAPI helper like `Depends`, or common collection method); a *self-edge* inside the same participant lane; or an *unresolved* short-name token. The raw edges are still shown below for audit.

_No resolved cross-file callees were found in the flow either — this handler likely depends entirely on third-party libraries or framework primitives._

## Step-by-step (raw call edges)

Every call edge the static-analysis pass identified for this handler, including ones the diagram suppressed as noise (HTTP-verb decorators, Python builtins, helpers like `Depends`/`Field`, common collection methods, and self-edges). The `Resolved` column tells you whether the callee was matched to a real chunk in this codebase.

| # | Depth | Caller | Callee | Participant | Resolved | Confidence | Source |
|---|---|---|---|---|---|---|---|
| 1 | 1 | `app.py::list_builds` | `get` | `app.py` | no | 0.50 | `app.py:379` |
| 2 | 1 | `app.py::list_builds` | `app.py::list_builds` | `app.py` | yes | 1.00 | `app.py:380` |
| 3 | 1 | `app.py::list_builds` | `HTTPException` | `app.py` | no | 0.50 | `app.py:383` |
| 4 | 1 | `app.py::list_builds` | `app.py::list_builds` | `app.py` | yes | 1.00 | `app.py:387` |

---

See also: [API reference](../../api-reference/routes/get__api_builds.md) — request / response schema, parameters, and OpenAPI fragment.
