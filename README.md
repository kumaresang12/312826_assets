# Todo List API

API for managing todo tasks with categories and priority levels.

## Features

- Create, read, update, and delete tasks
- Organize tasks with categories
- Set priority levels (low, medium, high)
- Track due dates and overdue tasks
- Filter and sort tasks
- Get task statistics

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

The API will be available at `http://localhost:8000`

### Using Docker

1. Build the image:
```bash
docker build -t todo-list-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 todo-list-api
```

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Tasks
- `GET /api/v1/tasks` - List all tasks (with filtering and sorting)
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/stats` - Get task statistics
- `GET /api/v1/tasks/{task_id}` - Get a specific task
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task
- `PATCH /api/v1/tasks/{task_id}/toggle` - Toggle task completion

### Categories
- `GET /api/v1/categories` - List all categories
- `POST /api/v1/categories` - Create a new category
- `GET /api/v1/categories/{category_id}` - Get a specific category
- `PUT /api/v1/categories/{category_id}` - Update a category
- `DELETE /api/v1/categories/{category_id}` - Delete a category

## Query Parameters for Tasks

- `search` - Search by text content
- `completed` - Filter by completion status (true/false)
- `category_id` - Filter by category
- `priority` - Filter by priority (low/medium/high)
- `sort_by` - Sort field (created_at/due_date/priority)
- `order` - Sort order (asc/desc)

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`