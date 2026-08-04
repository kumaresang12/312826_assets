# Accenture To-Do API

Task management API with categories and filtering capabilities.

## Features

- **Task Management**: Create, read, update, delete tasks
- **Categories**: Organize tasks with colored categories
- **Filtering**: Filter tasks by status, priority, and category
- **Sorting**: Sort tasks by creation date, due date, priority, or title
- **Completion Toggle**: Mark tasks as completed/pending
- **In-Memory Storage**: Uses in-memory dictionary for data persistence

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Tasks
- `GET /api/v1/tasks` - List all tasks with filtering and sorting
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{id}` - Get a specific task
- `PUT /api/v1/tasks/{id}` - Update a task
- `DELETE /api/v1/tasks/{id}` - Delete a task
- `PATCH /api/v1/tasks/{id}/complete` - Toggle task completion

### Categories
- `GET /api/v1/categories` - List all categories
- `POST /api/v1/categories` - Create a new category
- `GET /api/v1/categories/{id}` - Get a specific category
- `PUT /api/v1/categories/{id}` - Update a category
- `DELETE /api/v1/categories/{id}` - Delete a category

## Quick Start

### Local Development

1. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application:**
   ```bash
   python app.py
   ```

3. **Access the API:**
   - API: http://localhost:8000/api/v1
   - Documentation: http://localhost:8000/docs
   - Health check: http://localhost:8000/api/v1/health

### Docker

1. **Build the image:**
   ```bash
   docker build -t accenture-todo-api .
   ```

2. **Run the container:**
   ```bash
   docker run -p 8000:8000 accenture-todo-api
   ```

## Environment Variables

- `APP_BASE_PATH`: Optional base path for the application (default: "")
- `DEBUG`: Enable debug mode (default: false)

## Data Models

### Task
- `id`: Unique identifier (UUID)
- `title`: Task title (required, max 255 chars)
- `description`: Task description (optional, max 1000 chars)
- `priority`: LOW, MEDIUM, or HIGH (default: MEDIUM)
- `due_date`: Optional due date
- `completed`: Completion status (default: false)
- `category_id`: Optional category reference
- `created_at`: Creation timestamp
- `updated_at`: Last update timestamp
- `completed_at`: Completion timestamp

### Category
- `id`: Unique identifier (UUID)
- `name`: Category name (required, unique, max 100 chars)
- `color`: Hex color code (default: #6B7280)
- `task_count`: Number of associated tasks (computed)
- `created_at`: Creation timestamp
- `updated_at`: Last update timestamp

## Query Parameters

### Tasks Filtering
- `status`: "completed", "pending", or "all"
- `priority`: "LOW", "MEDIUM", or "HIGH"
- `sort_by`: "created_at", "due_date", "priority", or "title"
- `order`: "asc" or "desc"

## Sample Data

The application automatically seeds sample data on startup:
- 3 categories: Work, Personal, Shopping
- 5 sample tasks across different categories and priorities

## Technology Stack

- **Framework**: FastAPI
- **Validation**: Pydantic v2
- **Server**: Uvicorn
- **Storage**: In-memory dictionary
- **Python**: 3.11+

## Development Notes

- All data is stored in-memory and will be reset on application restart
- UUIDs are used for all entity identifiers
- Category names must be unique (case-insensitive)
- Deleting a category sets associated tasks' category_id to null
- Task completion automatically manages completed_at timestamp