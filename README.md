# Worklist Management API

API for managing tasks, assignments, and workflow status in a worklist application.

## Features

- **Task Management**: Create, read, update, delete tasks with priorities, statuses, and due dates
- **User Management**: Manage users with roles (admin, manager, member)
- **Category Management**: Organize tasks by categories with colors
- **Comments**: Add comments to tasks
- **Bulk Operations**: Bulk assign and update task statuses
- **Dashboard**: View statistics and recent activity
- **Reports**: Workload distribution and completion reports

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

### Using Docker

```bash
# Build the image
docker build -t worklist-api .

# Run the container
docker run -p 8000:8000 worklist-api
```

## API Documentation

Once running, access the interactive API documentation:

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Tasks
- `GET /api/v1/tasks` - List all tasks with filtering and pagination
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task by ID
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task
- `PATCH /api/v1/tasks/{task_id}/status` - Update task status
- `PATCH /api/v1/tasks/{task_id}/assign` - Assign task to a user
- `POST /api/v1/tasks/bulk-assign` - Bulk assign tasks
- `POST /api/v1/tasks/bulk-status` - Bulk update task statuses

### Users
- `GET /api/v1/users` - List all users
- `POST /api/v1/users` - Create a new user
- `GET /api/v1/users/{user_id}` - Get user by ID
- `PUT /api/v1/users/{user_id}` - Update a user
- `DELETE /api/v1/users/{user_id}` - Delete a user

### Categories
- `GET /api/v1/categories` - List all categories
- `POST /api/v1/categories` - Create a new category
- `GET /api/v1/categories/{category_id}` - Get category by ID
- `PUT /api/v1/categories/{category_id}` - Update a category
- `DELETE /api/v1/categories/{category_id}` - Delete a category

### Comments
- `GET /api/v1/comments` - List comments for a task
- `POST /api/v1/comments` - Add a comment to a task
- `DELETE /api/v1/comments/{comment_id}` - Delete a comment

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/activity` - Get recent activity feed

### Reports
- `GET /api/v1/reports/workload` - Get workload distribution report
- `GET /api/v1/reports/completion` - Get task completion report

### Health
- `GET /api/v1/health` - Health check endpoint

## Sample Data

The application comes pre-seeded with sample data including:
- 3 users (admin, manager, member)
- 3 categories (Development, Design, Documentation)
- 5 tasks with various statuses and priorities
- Sample comments and activity logs

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path for reverse proxy setups | (empty) |

## Project Structure

```
├── src/
│   ├── __init__.py
│   ├── main.py           # FastAPI application
│   ├── database.py       # In-memory store
│   ├── models.py         # Entity collection keys
│   ├── schemas.py        # Pydantic models
│   ├── routes/
│   │   ├── __init__.py
│   │   └── api.py        # API route handlers
│   └── services/
│       ├── __init__.py
│       └── core.py       # Business logic
├── app.py                # Uvicorn entry point
├── requirements.txt
├── Dockerfile
└── README.md