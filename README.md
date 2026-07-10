# Worklist App API

Task and work item management application with categories and priority tracking.

## Features

- Create, read, update, and delete work items
- Organize work items with categories
- Track status (pending, in_progress, completed, on_hold)
- Set priority levels (low, medium, high, critical)
- Due date tracking with overdue detection
- Search, filter, sort, and paginate work items
- Dashboard statistics

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the application:
```bash
python app.py
```

3. Access the API at `http://localhost:8000/api/v1`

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
- `GET /api/v1/work-items` - List work items with filtering and pagination
- `POST /api/v1/work-items` - Create a new work item
- `GET /api/v1/work-items/stats` - Get work item statistics
- `GET /api/v1/work-items/{id}` - Get a single work item
- `PUT /api/v1/work-items/{id}` - Update a work item
- `DELETE /api/v1/work-items/{id}` - Delete a work item
- `PATCH /api/v1/work-items/{id}/status` - Update work item status

### Categories
- `GET /api/v1/categories` - List all categories
- `POST /api/v1/categories` - Create a new category
- `PUT /api/v1/categories/{id}` - Update a category
- `DELETE /api/v1/categories/{id}` - Delete a category

## Query Parameters for Work Items

| Parameter | Type | Description |
|-----------|------|-------------|
| search | string | Search in title and description |
| status | string[] | Filter by status |
| priority | string[] | Filter by priority |
| due_date_from | date | Filter by due date start |
| due_date_to | date | Filter by due date end |
| sort_by | string | Sort field (due_date, created_at, priority, title) |
| sort_order | string | Sort direction (asc, desc) |
| page | integer | Page number (default: 1) |
| page_size | integer | Items per page (default: 20, max: 100) |

## Data Models

### Work Item
- `id` - UUID
- `title` - String (1-100 chars)
- `description` - String (optional, max 1000 chars)
- `status` - pending, in_progress, completed, on_hold
- `priority` - low, medium, high, critical
- `due_date` - DateTime (optional)
- `category_id` - UUID (optional)
- `is_overdue` - Boolean (computed)
- `created_at` - DateTime
- `updated_at` - DateTime

### Category
- `id` - UUID
- `name` - String (1-50 chars, unique)
- `color` - Hex color code (default: #6B7280)
- `created_at` - DateTime
- `updated_at` - DateTime