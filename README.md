# Todo Application API

REST API for managing tasks, categories, and user preferences in a todo application.

## Features

- **Task Management**: Create, read, update, delete tasks with priorities, due dates, and categories
- **Category System**: Organize tasks with colored categories
- **User Settings**: Customizable application preferences and defaults
- **Search & Filter**: Search tasks by title/description, filter by status, priority, category
- **Pagination**: Efficient handling of large task lists
- **Real-time Computed Fields**: Automatic overdue detection, task counts

## API Endpoints

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering, sorting, and pagination
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{id}` - Get task by ID
- `PUT /api/v1/tasks/{id}` - Update task
- `DELETE /api/v1/tasks/{id}` - Delete task
- `PATCH /api/v1/tasks/{id}/complete` - Mark task as completed

### Categories
- `GET /api/v1/categories` - List all categories
- `POST /api/v1/categories` - Create a new category
- `GET /api/v1/categories/{id}` - Get category by ID
- `PUT /api/v1/categories/{id}` - Update category
- `DELETE /api/v1/categories/{id}` - Delete category

### Settings
- `GET /api/v1/settings` - Get application settings
- `PUT /api/v1/settings` - Update application settings

### System
- `GET /api/v1/health` - Health check endpoint

## Quick Start

### Using Docker

```bash
# Build and run the container
docker build -t todo-api .
docker run -p 8000:8000 todo-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, visit:
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

## Data Models

### Task
- **id**: Unique identifier (UUID)
- **title**: Task title (required, max 200 chars)
- **description**: Optional task description (max 1000 chars)
- **due_date**: Optional due date/time
- **priority**: Priority level (low, medium, high, urgent)
- **status**: Task status (pending, completed, archived)
- **category_id**: Optional category reference
- **is_overdue**: Computed field indicating if task is past due
- **category_name**: Computed field with category name
- **created_at**: Creation timestamp
- **updated_at**: Last modification timestamp

### Category
- **id**: Unique identifier (UUID)
- **name**: Category name (required, unique, max 100 chars)
- **description**: Optional description (max 500 chars)
- **color**: Hex color code (default: #3B82F6)
- **task_count**: Computed count of non-archived tasks
- **created_at**: Creation timestamp
- **updated_at**: Last modification timestamp

### Settings
- **id**: Unique identifier (UUID, singleton)
- **default_priority**: Default priority for new tasks
- **auto_archive_completed**: Whether to auto-archive completed tasks
- **archive_after_days**: Days after which to archive completed tasks
- **notifications_enabled**: Whether notifications are enabled
- **theme**: UI theme preference (light, dark, auto)
- **updated_at**: Last modification timestamp

## Query Parameters

### Task Filtering
- `status`: Filter by task status (pending, completed, archived)
- `category_id`: Filter by category UUID
- `priority`: Filter by priority level (low, medium, high, urgent)
- `search`: Search in title and description
- `sort_by`: Sort field (created_at, due_date, priority, title)
- `order`: Sort order (asc, desc)
- `page`: Page number (default: 1)
- `page_size`: Items per page (default: 20, max: 100)

### Category Filtering
- `search`: Search in category name

## Business Rules

- Category names must be unique (case-insensitive)
- Tasks with due dates in the past and status='pending' are marked as overdue
- Settings maintains exactly one record (singleton pattern)
- Tasks can exist without categories (category_id can be null)
- Deleting a category with active tasks returns HTTP 422 error
- Completing an already completed task returns HTTP 422 error

## Error Responses

All error responses follow this format:
```json
{
  "status_code": 404,
  "error_type": "not_found",
  "message": "Task not found",
  "details": null
}
```

## Technology Stack

- **FastAPI**: Modern Python web framework
- **Pydantic v2**: Data validation and serialization
- **Uvicorn**: ASGI server
- **In-memory Storage**: No external database required
- **Docker**: Containerized deployment

## Development Notes

This application uses in-memory storage for simplicity and portability. All data is lost when the application restarts. For production use, consider integrating with a persistent database system.

The API includes sample data that is automatically seeded on startup for development and testing purposes.