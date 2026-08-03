# Task Management API

A FastAPI-based REST API for managing tasks, projects, and team members with in-memory storage.

## Features

- **Projects**: Create and manage projects with status tracking and task counts
- **Tasks**: Assign tasks to team members with priority levels and due dates  
- **Team Members**: Manage team members with role-based organization
- **Search & Filtering**: Full-text search and multi-field filtering
- **Pagination**: Efficient pagination for all list endpoints
- **Validation**: Comprehensive request validation using Pydantic

## Quick Start

### Using Docker (Recommended)

1. **Build and run the container:**
   ```bash
   docker build -t task-management-api .
   docker run -p 8000:8000 task-management-api
   ```

2. **Access the API:**
   - API: http://localhost:8000/api/v1
   - Interactive docs: http://localhost:8000/docs
   - Health check: http://localhost:8000/api/v1/health

### Local Development

1. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the server:**
   ```bash
   python app.py
   # or
   uvicorn src.main:app --host 0.0.0.0 --port 8000 --reload
   ```

## API Endpoints

### Projects
- `GET /api/v1/projects` - List projects with filtering and search
- `POST /api/v1/projects` - Create new project  
- `GET /api/v1/projects/{id}` - Get project details
- `PUT /api/v1/projects/{id}` - Update project
- `DELETE /api/v1/projects/{id}` - Delete project (cascades to tasks)

### Tasks  
- `GET /api/v1/tasks` - List tasks with filtering and search
- `POST /api/v1/tasks` - Create new task
- `GET /api/v1/tasks/{id}` - Get task details
- `PUT /api/v1/tasks/{id}` - Update task
- `DELETE /api/v1/tasks/{id}` - Delete task

### Team Members
- `GET /api/v1/team-members` - List team members with filtering and search  
- `POST /api/v1/team-members` - Create new team member
- `GET /api/v1/team-members/{id}` - Get team member details
- `PUT /api/v1/team-members/{id}` - Update team member
- `DELETE /api/v1/team-members/{id}` - Delete team member (nullifies task assignments)

## Query Parameters

All list endpoints support:
- `search` - Full-text search across relevant fields
- `page` - Page number (default: 1)  
- `page_size` - Items per page (default: 20, max: 100)

Additional filters per endpoint:
- **Projects**: `status` (active|completed|archived)
- **Tasks**: `project_id`, `status`, `priority`, `assignee_id`  
- **Team Members**: `role` (admin|manager|developer|designer|qa)

## Data Model

### Project
- Unique names within active projects only
- Automatic task count computation
- Status: active, completed, archived

### Task  
- Belongs to one project (required)
- Optionally assigned to team member
- Status: todo, in_progress, completed, blocked
- Priority: low, medium, high, urgent
- Auto-computed overdue status

### Team Member
- Unique email addresses globally
- Role-based organization
- Automatic task count computation

## Sample Data

The API includes sample data on startup:
- 4 team members with different roles
- 3 projects in various states  
- 5 tasks demonstrating relationships and statuses

## Environment Variables

Copy `.env.example` to `.env` and customize:

```env
APP_BASE_PATH=""     # Base path for deployment (e.g., "/api" for subpath hosting)
DEBUG=false          # Enable debug mode
LOG_LEVEL=info       # Logging level
```

## Architecture

- **FastAPI**: Modern async web framework
- **Pydantic**: Data validation and serialization  
- **In-Memory Storage**: Dict-based storage for simplicity
- **No Database**: Fully self-contained with no external dependencies

## Development

The codebase follows standard FastAPI patterns:
- `src/main.py` - Application setup and static file serving
- `src/routes/api.py` - API route definitions
- `src/schemas.py` - Pydantic request/response models
- `src/services/core.py` - Business logic and data operations
- `src/database.py` - In-memory storage management

## Production Notes

This implementation uses in-memory storage for simplicity. For production use:
- Replace in-memory store with persistent database
- Add authentication and authorization  
- Implement proper logging and monitoring
- Add comprehensive error handling
- Set up CI/CD pipeline