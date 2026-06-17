# Worklist Task Management API

RESTful API for task management system with CRUD operations, filtering, and team collaboration features.

## Features

- **Tasks**: Create, read, update, delete tasks with status, priority, assignees, and due dates
- **Projects**: Organize tasks into projects with status tracking
- **Team Members**: Manage team members for task assignments
- **Tags**: Flexible tagging system for task categorization
- **Filtering & Search**: Full-text search and multi-criteria filtering
- **Pagination**: Efficient pagination for all list endpoints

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

### Docker

1. Build the image:
```bash
docker build -t worklist-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 worklist-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering, sorting, and pagination
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task by ID
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task
- `PATCH /api/v1/tasks/{task_id}/status` - Quick status update

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project by ID
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project

### Team Members
- `GET /api/v1/team-members` - List team members

### Tags
- `GET /api/v1/tags` - List all available tags

## Query Parameters

### Task Filtering
- `search` - Full-text search in title and description
- `status` - Filter by status (todo, in_progress, in_review, done, cancelled)
- `priority` - Filter by priority (low, medium, high, urgent)
- `assignee_id` - Filter by assignee UUID
- `project_id` - Filter by project UUID
- `tag` - Filter by tag (can be repeated for multiple tags)
- `due_before` - Filter tasks due before date (YYYY-MM-DD)
- `due_after` - Filter tasks due after date (YYYY-MM-DD)
- `sort_by` - Sort field (created_at, due_date, priority, title, status)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Data Models

### Task
- `id` - UUID (auto-generated)
- `task_number` - Sequential identifier (TASK-NNN)
- `title` - Task title (required, max 200 chars)
- `description` - Task description (max 5000 chars)
- `status` - todo, in_progress, in_review, done, cancelled
- `priority` - low, medium, high, urgent
- `assignee_id` - Team member UUID
- `project_id` - Project UUID
- `due_date` - Due date (YYYY-MM-DD)
- `tags` - Array of strings (max 10 tags)
- `is_overdue` - Computed field
- `created_at` - Creation timestamp
- `updated_at` - Last update timestamp

### Project
- `id` - UUID (auto-generated)
- `name` - Project name (required, unique, max 100 chars)
- `description` - Project description (max 2000 chars)
- `status` - active, archived, on_hold
- `color` - Hex color code (default: #6366f1)
- `task_count` - Computed field
- `created_at` - Creation timestamp
- `updated_at` - Last update timestamp

### Team Member
- `id` - UUID (auto-generated)
- `name` - Member name (max 100 chars)
- `email` - Email address (unique)
- `avatar_url` - Avatar URL (optional)

## Sample Data

The application comes pre-seeded with sample data:
- 4 team members
- 3 projects
- 5 tasks with various statuses and priorities

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`