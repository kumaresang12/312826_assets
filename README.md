# Todo Application API

A production-ready TODO application with task management, categories, and user profiles built with FastAPI.

## Features

- **Task Management**: Create, read, update, delete tasks with priority levels and due dates
- **Categories**: Organize tasks with color-coded categories
- **User Profiles**: Manage user preferences including theme and timezone settings  
- **Dashboard Stats**: View completion rates and category breakdowns
- **Search & Filter**: Find tasks by title, description, status, category, and priority
- **Pagination**: Efficient handling of large task lists

## Quick Start

### Using Docker

```bash
# Build and run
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

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering, sorting, and pagination
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{id}` - Get task details
- `PUT /api/v1/tasks/{id}` - Update a task
- `DELETE /api/v1/tasks/{id}` - Delete a task

### Categories
- `GET /api/v1/categories` - List all categories
- `POST /api/v1/categories` - Create a new category
- `GET /api/v1/categories/{id}` - Get category details
- `PUT /api/v1/categories/{id}` - Update a category
- `DELETE /api/v1/categories/{id}` - Delete a category

### Profile
- `GET /api/v1/profile` - Get user profile
- `PUT /api/v1/profile` - Update user profile

### Statistics
- `GET /api/v1/stats` - Get dashboard statistics

## Task Filtering Options

The `/tasks` endpoint supports extensive filtering:
- `status`: Filter by task status (pending, completed, archived)
- `category_id`: Filter by category UUID
- `priority`: Filter by priority level (low, medium, high)
- `search`: Search in task title and description
- `sort_by`: Sort by field (title, due_date, priority, created_at)
- `order`: Sort order (asc, desc)
- `page` & `page_size`: Pagination controls

## Data Model

### Task
- Title, description, priority level
- Due date with overdue detection
- Status tracking (pending/completed/archived)
- Category association

### Category  
- Name, color, description
- Task count tracking
- Unique name constraint

### Profile
- User preferences (theme, timezone, notifications)
- Task completion statistics

## Architecture

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization  
- **In-Memory Storage**: Simple dict-based persistence for development
- **Docker Ready**: Production-ready containerization

## Development

The application uses an in-memory data store for simplicity. Sample data is automatically seeded on startup.

For production deployment, consider integrating with a persistent database like PostgreSQL.