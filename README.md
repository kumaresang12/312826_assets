# Reinvention.AI Worklist API

FastAPI backend implementing the Reinvention.AI Worklist OpenAPI contract using in-memory dict storage.

## Features

- **Worklist** — flat and grouped views of tasks with multi-value filters, search, sort, and pagination
- **Projects / Clients / Steps** — full CRUD with soft-delete on projects and cascading validity rules
- **Dashboard summary** — aggregated counts of tasks by status, client, project, and type
- **Marketplace** — list & detail of reusable AI assets
- **Favorites** — add/remove favorites for projects, marketplace items, and tasks
- **Notifications** — list, unread filter, mark as read
- **Global search** — across tasks, projects, clients
- **User preferences** — theme + results-per-page
- **Chats** — recent AI chat list with create/delete

## Quick Start

### Local

```bash
pip install -r requirements.txt
python app.py
```

Then visit:
- API docs: http://localhost:8000/docs
- Health: http://localhost:8000/api/v1/health

### Docker

```bash
docker build -t worklist-api .
docker run -p 8000:8000 worklist-api
```

## API Base

All endpoints are mounted under `/api/v1`. Set `APP_BASE_PATH` in `.env` to add a prefix (e.g. `/worklist` → `/worklist/api/v1/...`).

## Storage

In-memory Python dict — data resets on restart. Sample data is auto-seeded at startup.