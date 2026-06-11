# Reinvention.AI Worklist API

In-memory FastAPI implementation of the Reinvention.AI Worklist + supporting nav pages
(Dashboard, Marketplace, Projects, Favorites, Notifications, Recent Chats).

## Features

- **Worklist tasks** — keyword search, multi-value filters (client, project, task type, status),
  column sort, pagination, list / grouped views.
- **Projects** — CRUD with soft-delete cascading to steps and worklist tasks.
- **Clients / Steps** — lightweight lookup endpoints with computed counts.
- **Dashboard summary** — pending/completed task counts, active projects/clients, task type histogram.
- **Marketplace, Favorites, Chats, Notifications** — supporting endpoints for the platform shell.
- **In-memory store** — no database, no migrations; seeded with realistic sample data on startup.

## Running locally

```bash
pip install -r requirements.txt
python app.py
```

The API is served at <http://localhost:8000/api/v1>. Swagger UI is available at
<http://localhost:8000/docs>.

## Running with Docker

```bash
docker build -t reinvention-worklist-api .
docker run -p 8000:8000 reinvention-worklist-api
```

## Endpoints

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/v1/health` | Health check |
| GET | `/api/v1/clients` | List clients |
| GET | `/api/v1/projects` | List projects |
| POST | `/api/v1/projects` | Create project |
| GET/PUT/DELETE | `/api/v1/projects/{project_id}` | Manage project |
| GET | `/api/v1/steps` | List steps |
| GET | `/api/v1/worklist/tasks` | List worklist tasks |
| GET | `/api/v1/worklist/tasks/{task_id}` | Get task |
| PATCH | `/api/v1/worklist/tasks/{task_id}` | Toggle task status |
| GET | `/api/v1/dashboard/summary` | KPI summary |
| GET | `/api/v1/marketplace/items` | List marketplace items |
| GET | `/api/v1/marketplace/items/{item_id}` | Get marketplace item |
| GET/POST | `/api/v1/favorites` | List/add favorites |
| DELETE | `/api/v1/favorites/{favorite_id}` | Remove favorite |
| GET/POST | `/api/v1/chats` | List/create chats |
| PATCH/DELETE | `/api/v1/chats/{chat_id}` | Update/delete chat |
| GET | `/api/v1/notifications` | List notifications |
| PATCH | `/api/v1/notifications/{notification_id}/read` | Mark notification read |

## Notes

- All data is held in a process-local in-memory dict (`src/database.py`). Restarting the app
  resets the store and re-seeds sample data.
- Worklist queries always exclude tasks whose project or step has been (soft-)deleted, and
  tasks not assigned to the current user (`CURRENT_USER_ID` constant in `src/services/core.py`).