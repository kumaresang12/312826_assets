# Todo Application API

A simple task management API for creating, updating, and organizing todos with categories.

## Features

- **Task Management**: Create, read, update, and delete tasks
- **Category Organization**: Organize tasks into custom categories
- **Task Filtering**: Filter tasks by status, priority, category, and search terms
- **Task Completion**: Toggle task completion status
- **Sorting**: Sort tasks by title, priority, due date, or creation date
- **In-Memory Storage**: Uses in-memory dictionary storage (no database required)

## Quick Start

### Using Docker (Recommended)

1. **Build and run the container:**
   ```bash
   docker build -t todo-api .
   docker run -p 8000:8000 todo-api
   ```

2. **Access the application:**
   - API: http://localhost:8000/api/v1
   - Interactive API docs: http://localhost:8000/docs
   - Health check: http://localhost:8000/api/v1/health

### Local Development

1. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application:**
   ```bash
   python app.py
   ```

3. **Access the application:**
   - API: http://localhost:8000/api/v1
   - Interactive API docs: http://localhost:8000/docs

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Tasks
- `GET /api/v1/tasks` - List all tasks with filtering and sorting
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{id}` - Get a specific task
- `PUT /api/v1/tasks/{id}` - Update a task
- `DELETE /api/v1/tasks/{id}` - Delete a task
- `PATCH /api/v1/tasks/{id}/complete` - Toggle task completion status

### Categories
- `GET /api/v1/categories` - List all categories
- `POST /api/v1/categories` - Create a new category
- `GET /api/v1/categories/{id}` - Get a specific category
- `PUT /api/v1/categories/{id}` - Update a category
- `DELETE /api/v1/categories/{id}` - Delete a category

## Task Filtering and Sorting

### Query Parameters for GET /api/v1/tasks

- `status`: Filter by completion status (`pending`, `completed`, `all`)
- `priority`: Filter by priority level (`low`, `medium`, `high`)
- `category_id`: Filter by category UUID
- `search`: Search in task title and description
- `sort_by`: Sort field (`title`, `priority`, `due_date`, `created_at`)
- `order`: Sort order (`asc`, `desc`)

### Example Requests

```bash
# Get all pending high-priority tasks
curl "http://localhost:8000/api/v1/tasks?status=pending&priority=high"

# Search for tasks containing "report"
curl "http://localhost:8000/api/v1/tasks?search=report"

# Get tasks sorted by due date (ascending)
curl "http://localhost:8000/api/v1/tasks?sort_by=due_date&order=asc"
```

## Data Models

### Task
- `id`: Unique UUID (auto-generated)
- `title`: Task title (required, max 255 characters)
- `description`: Optional task description
- `completed`: Boolean completion status (default: false)
- `priority`: Priority level - low, medium, high (default: medium)
- `due_date`: Optional due date (YYYY-MM-DD format)
- `category_id`: Optional category UUID reference
- `category_name`: Category name (read-only, joined from category)
- `created_at`: Creation timestamp (auto-generated)
- `updated_at`: Last update timestamp (auto-updated)

### Category
- `id`: Unique UUID (auto-generated)
- `name`: Category name (required, unique, max 100 characters)
- `color`: Optional hex color code (#RRGGBB format)
- `task_count`: Number of associated tasks (read-only)
- `created_at`: Creation timestamp (auto-generated)
- `updated_at`: Last update timestamp (auto-updated)

## Sample Data

The application comes pre-loaded with sample data including:

### Categories:
- Personal (#3B82F6 - blue)
- Work (#EF4444 - red)
- Shopping (#10B981 - green)

### Tasks:
- Review quarterly reports (Work, high priority)
- Buy groceries (Shopping, medium priority)
- Schedule dentist appointment (Personal, low priority)
- Update project documentation (Work, completed)
- Plan weekend trip (Personal, low priority)

## Configuration

Environment variables can be set in a `.env` file:

- `APP_BASE_PATH`: Base path for the application (default: "")
- `DEBUG`: Enable debug mode (default: false)
- `LOG_LEVEL`: Logging level (default: "info")

## Architecture

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: Simple dictionary-based storage
- **UUID**: Universally unique identifiers for all entities
- **ISO 8601**: Timestamp format for dates and times

## Development

The application uses a clean architecture with:

- `src/main.py`: FastAPI application setup and configuration
- `src/routes/api.py`: API route handlers
- `src/services/core.py`: Business logic and data operations
- `src/schemas.py`: Pydantic models for request/response validation
- `src/database.py`: In-memory storage management
- `src/models.py`: Data model definitions

## Error Handling

The API returns structured error responses:

```json
{
  "status_code": 404,
  "error_type": "not_found",
  "message": "Task not found",
  "details": null
}
```

Common status codes:
- `200`: Success
- `201`: Created
- `204`: No Content (for deletions)
- `404`: Not Found
- `422`: Validation Error