# Worklist Application API

API for managing work items, tracking progress, and organizing tasks.

## Features

- Create, read, update, and delete work items
- Organize work items by categories
- Track status changes with history
- Filter and search work items
- Paginated list views
- Status summary statistics

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the server:
```bash
python app.py
```

The API will be available at `http://localhost:8000`.

### Docker

1. Build the image:
```bash
docker build -t worklist-app .
```

2. Run the container:
```bash
docker run -p 8000:8000 worklist-app
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Work Items
- `GET /api/v1/work-items` - List work items with filtering, sorting, and pagination
- `POST /api/v1/work-items` - Create a new work item
- `GET /api/v1/work-items/summary` - Get work items summary by status
- `GET /api/v1/work-items/{id}` - Get work item details with status history
- `PUT /api/v1/work-items/{id}` - Update a work item
- `DELETE /api/v1/work-items/{id}` - Delete a work item
- `PATCH /api/v1/work-items/{id}/status` - Update work item status
- `GET /api/v1/work-items/{id}/history` - Get status change history

### Categories
- `GET /api/v1/categories` - List all categories
- `POST /api/v1/categories` - Create a new category
- `GET /api/v1/categories/{id}` - Get category details
- `PUT /api/v1/categories/{id}` - Update a category
- `DELETE /api/v1/categories/{id}` - Delete a category

## Query Parameters for Work Items List

| Parameter | Type | Description |
|-----------|------|-------------|
| search | string | Search by title or description |
| status | string | Filter by status (pending, in_progress, on_hold, completed, cancelled) |
| priority | string | Filter by priority (low, medium, high, critical) |
| category_id | uuid | Filter by category |
| due_date_from | date | Filter by due date start |
| due_date_to | date | Filter by due date end |
| sort_by | string | Sort field (due_date, priority, created_at, status, title) |
| order | string | Sort order (asc, desc) |
| page | integer | Page number (default: 1) |
| page_size | integer | Items per page (default: 20, max: 100) |

## API Documentation

Once the server is running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`