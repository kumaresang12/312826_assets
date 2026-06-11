# Reinvention.AI Worklist API

FastAPI backend for the consolidated Worklist platform. Surfaces tasks assigned
to platform users across clients, projects, journeys and steps, and powers the
sidebar navigation pages (Dashboard, Marketplace, Projects, Favorites,
Notifications, Chats).

## Tech Stack

- **Python 3.11+**
- **FastAPI** + **Uvicorn**
- **Pydantic v2**
- **In-memory dict storage** (no database required)

## Run Locally

```bash
pip install -r requirements.txt
python app.py
```

The API is available at `http://localhost:8000/api/v1` and OpenAPI docs at
`http://localhost:8000/docs`.

## Run with Docker

```bash
docker build -t reinvention-worklist-api .
docker run -p 8000:8000 reinvention-worklist-api
```

## Key Endpoints

| Method | Path                                  | Description                          |
|--------|---------------------------------------|--------------------------------------|
| GET    | `/api/v1/health`                      | Health check                         |
| GET    | `/api/v1/clients`                     | List clients                         |
| GET    | `/api/v1/projects`                    | List projects (paginated)            |
| POST   | `/api/v1/projects`                    | Create project                       |
| GET    | `/api/v1/worklist`                    | Paginated worklist (filters, sort)   |
| GET    | `/api/v1/worklist/grouped`            | Grouped by client → project          |
| PATCH  | `/api/v1/worklist/{task_id}/status`   | Toggle task status                   |
| GET    | `/api/v1/dashboard/summary`           | Dashboard metrics                    |
| GET    | `/api/v1/marketplace`                 | Marketplace catalogue                |
| GET    | `/api/v1/favorites`                   | User favorites                       |
| GET    | `/api/v1/notifications`               | Notifications + unread count         |
| GET    | `/api/v1/chats`                       | Recent chats                         |

## Notes

- All data is seeded in-memory at startup with realistic sample records.
- Soft-deleted projects (and their tasks/steps/journeys) are excluded from worklist queries.
- Multi-value filters (`client_id`, `project_id`, `task_type`) accept repeated query params.