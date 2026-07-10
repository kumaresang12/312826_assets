# Project Management API

A FastAPI-based project and task management system with in-memory storage.

## Features

- **User Management**: Create and manage users with different roles (admin, project_manager, developer, viewer)
- **Project Management**: Create projects with owners, budgets, due dates, and status tracking
- **Task Management**: Assign tasks to users with priorities, status tracking, and progress monitoring
- **Search & Filtering**: Search and filter projects and tasks by various criteria
- **Pagination**: Paginated results for all list endpoints
- **Progress Tracking**: Automatic calculation of project progress based on task completion

## API Documentation

Once running, visit:
- **Interactive API Docs**: http://localhost:8000/docs
- **ReDoc Documentation**: http://localhost:8000/redoc

## Quick Start

### Using Python

1. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application**:
   ```bash
   python app.py
   ```

3. **Access the API**: http://localhost:8000

### Using Docker

1. **Build the image**:
   ```bash
   docker build -t project-management-api .
   ```

2. **Run the container**:
   ```bash
   docker run -p 8000:8000 project-management-api
   ```

3. **Access the API**: http://localhost:8000

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Users
- `GET /api/v1/users` - List users with filtering and pagination
- `POST /api/v1/users` - Create a new user
- `GET /api/v1/users/{id}` - Get user by ID
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Delete user

### Projects  
- `GET /api/v1/projects` - List projects with filtering, sorting, and pagination
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{id}` - Get project by ID with task counts and progress
- `PUT /api/v1/projects/{id}` - Update project
- `DELETE /api/v1/projects/{id}` - Delete project (cascades to tasks)

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering, sorting, and pagination  
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{id}` - Get task by ID with project and assignee details
- `PUT /api/v1/tasks/{id}` - Update task
- `DELETE /api/v1/tasks/{id}` - Delete task

## Data Model

### User Roles
- **admin**: Full system access, can manage all resources
- **project_manager**: Can create/manage projects and assign tasks
- **developer**: Can be assigned tasks and update task status
- **viewer**: Read-only access to projects and tasks

### Project Status
- **planning**: Initial project setup phase
- **active**: Project is currently in progress
- **on_hold**: Project is temporarily paused
- **completed**: Project has been finished
- **cancelled**: Project has been terminated

### Task Status
- **todo**: Task is ready to be worked on
- **in_progress**: Task is currently being worked on
- **review**: Task is complete and awaiting review
- **done**: Task has been completed and approved

### Task Priority
- **low**: Nice-to-have features or minor improvements
- **medium**: Standard feature development (default)
- **high**: Important features or bug fixes
- **critical**: Urgent issues that block other work

## Business Rules

1. **Project Ownership**: Only users with `admin` or `project_manager` roles can own projects
2. **Task Assignment**: Tasks can only be assigned to users with `developer` or `project_manager` roles
3. **Email Uniqueness**: User email addresses must be unique across the system
4. **Cascade Deletion**: Deleting a project removes all associated tasks
5. **User Reassignment**: Deleting a user reassigns their owned projects to an admin
6. **Progress Calculation**: Project progress is automatically calculated as (completed_tasks / total_tasks * 100)
7. **Overdue Detection**: Tasks are marked as overdue if due_date < today and status != 'done'

## Sample Data

The application starts with sample data including:
- 5 users with different roles
- 3 projects in various states
- 5 tasks with different priorities and statuses

## Environment Variables

- `APP_BASE_PATH`: Base path for the API (default: empty for root path)
- `ENV`: Environment name (default: development)

## Architecture

- **FastAPI**: Modern, fast web framework with automatic API documentation
- **Pydantic**: Data validation and serialization using Python type hints
- **In-Memory Storage**: Simple dict-based storage for development and testing
- **Uvicorn**: ASGI server for serving the FastAPI application

## Development

The application uses an in-memory storage system, so all data is reset when the application restarts. This makes it perfect for development, testing, and demonstrations.

For production use, replace the in-memory storage with a proper database like PostgreSQL, MongoDB, or SQLite.