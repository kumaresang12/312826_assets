# Reinvention.AI Worklist API

FastAPI backend for the My Worklist consolidated task view, with supporting endpoints for Dashboard, Marketplace, Projects, Favorites, Notifications, and Chats. Uses an in-memory dictionary for storage (no database required).

## Run locally

```bash
pip install -r requirements.txt
python app.py
```

API available at: `http://localhost:8000/api/v1`

## Run with Docker

```bash
docker build -t worklist-api .
docker run -p 8000:8000 worklist-api
```

## Endpoints

- `GET /api/v1/health`
- `GET /api/v1/clients`
- `GET|POST /api/v1/projects`
- `GET|PUT|DELETE /api/v1/projects/{project_id}`
- `GET /api/v1/worklist/tasks` (search, multi-value filters, sort, view=flat|grouped, pagination)
- `GET /api/v1/worklist/tasks/{task_id}`
- `PATCH /api/v1/worklist/tasks/{task_id}/status`
- `GET /api/v1/worklist/summary`
- `GET /api/v1/marketplace/items`
- `GET /api/v1/marketplace/items/{item_id}`
- `GET|POST /api/v1/favorites`
- `DELETE /api/v1/favorites/{favorite_id}`
- `GET /api/v1/notifications`
- `PATCH /api/v1/notifications/{notification_id}/read`
- `GET|POST /api/v1/chats`
- `DELETE /api/v1/chats/{chat_id}`

Interactive docs: `http://localhost:8000/docs`