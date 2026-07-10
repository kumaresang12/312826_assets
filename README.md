# Task Management System API

A FastAPI-based REST API for managing projects, tasks, and users. This is a complete implementation of the OpenAPI specification provided.

## Features

- **User Management**: Create, read, update, delete users with role-based access
- **Project Management**: Manage projects with ownership and status tracking
- **Task Management**: Create and assign tasks with priorities, due dates, and status tracking
- **Authentication**: Simple JWT-like token authentication
- **Filtering & Pagination**: Advanced filtering and pagination on all list endpoints
- **In-Memory Storage**: Uses Python dictionaries for data persistence

## Quick Start

### Using Docker

```bash
# Build and run the container
docker build -t task-management-api .
docker run -p 8000:8000 task-management-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the development server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **OpenAPI JSON**: http://localhost:8000/openapi.json

## Sample Data

The application automatically seeds with sample data on startup:

- **Users**: Admin, Project Manager, Developer, and Viewer roles
- **Projects**: Website Redesign and Mobile App Development
- **Tasks**: Various tasks assigned to different users

### Default Login Credentials

```
Admin: admin@example.com / admin123
PM: pm@example.com / pm123456
Developer: dev@example.com / dev123456
Viewer: viewer@example.com / viewer123
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login

### Users
- `GET /api/v1/users` - List users with filtering
- `POST /api/v1/users` - Create new user  
- `GET /api/v1/users/{id}` - Get user by ID
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Delete user

### Projects
- `GET /api/v1/projects` - List projects with filtering
- `POST /api/v1/projects` - Create new project
- `GET /api/v1/projects/{id}` - Get project by ID
- `PUT /api/v1/projects/{id}` - Update project
- `DELETE /api/v1/projects/{id}` - Delete project

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering
- `POST /api/v1/tasks` - Create new task
- `GET /api/v1/tasks/{id}` - Get task by ID  
- `PUT /api/v1/tasks/{id}` - Update task
- `DELETE /api/v1/tasks/{id}` - Delete task

## Configuration

Environment variables can be set in a `.env` file:

```
APP_BASE_PATH=""    # Base path for API (default: empty)
DEBUG=false         # Debug mode (default: false)
```

## Data Model

### User
- ID, name, email (unique), password, role
- Roles: ADMIN, PROJECT_MANAGER, DEVELOPER, VIEWER

### Project  
- ID, name, description, status, owner, start/end dates
- Status: ACTIVE, COMPLETED, ARCHIVED

### Task
- ID, title, description, status, priority, project assignment
- Status: TODO, IN_PROGRESS, DONE, CANCELLED  
- Priority: LOW, MEDIUM, HIGH, URGENT

## Development

The application uses:
- **FastAPI** for the web framework
- **Pydantic v2** for data validation
- **In-memory storage** using Python dictionaries
- **UUID** for entity IDs
- **BCrypt** for password hashing

## License

MIT License