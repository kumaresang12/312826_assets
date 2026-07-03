# Todo Application API

REST API for a full-stack todo application with task management, user authentication, and priority-based organization.

## Features

- User management with registration and profile updates
- Task CRUD operations with filtering, sorting, and pagination
- Category management for organizing tasks
- Task statistics and analytics
- Priority-based task organization (low, medium, high)
- Due date tracking with overdue detection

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

The API will be available at `http://localhost:8000`.

### Docker

1. Build the image:
```bash
docker build -t todo-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 todo-api
```

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Users
- `POST /api/v1/users` - Register a new user
- `GET /api/v1/users/me` - Get current user profile
- `PUT /api/v1/users/me` - Update current user profile

### Tasks
- `GET /api/v1/tasks` - List tasks (with filtering, sorting, pagination)
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/stats` - Get task statistics
- `GET /api/v1/tasks/{id}` - Get a single task
- `PUT /api/v1/tasks/{id}` - Update a task
- `DELETE /api/v1/tasks/{id}` - Delete a task
- `PATCH /api/v1/tasks/{id}/complete` - Toggle task completion

### Categories
- `GET /api/v1/categories` - List all categories
- `POST /api/v1/categories` - Create a new category
- `GET /api/v1/categories/{id}` - Get a single category
- `PUT /api/v1/categories/{id}` - Update a category
- `DELETE /api/v1/categories/{id}` - Delete a category

## Query Parameters for Tasks

| Parameter | Type | Description |
|-----------|------|-------------|
| status | string | Filter by status: `all`, `active`, `completed` |
| priority | string | Filter by priority: `low`, `medium`, `high` |
| search | string | Search in title and description |
| due_date_from | date | Filter tasks due on or after this date |
| due_date_to | date | Filter tasks due on or before this date |
| sort_by | string | Sort field: `created_at`, `due_date`, `priority`, `title` |
| order | string | Sort order: `asc`, `desc` |
| page | integer | Page number (default: 1) |
| limit | integer | Items per page (default: 20, max: 100) |

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Sample Data

The application starts with pre-seeded sample data including:
- A demo user (demo@example.com)
- 3 categories (Work, Personal, Shopping)
- 5 sample tasks with various priorities and due dates