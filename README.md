# Project Management System API

A FastAPI-based project management system that provides comprehensive functionality for managing users, projects, tasks, and documents. This application serves as a Spring Boot migration of a Laravel project management application.

## Features

- **User Management**: Role-based access control with admin, project manager, team lead, developer, and designer roles
- **Project Management**: Create and manage projects with status tracking, priority levels, and date management
- **Task Management**: Comprehensive task tracking with assignments, due dates, and status management
- **Document Management**: File and content management associated with projects
- **Authentication**: JWT-based authentication system
- **Search & Filtering**: Advanced filtering and search capabilities across all entities
- **Pagination**: Efficient data pagination for large datasets

## Quick Start

### Using Docker (Recommended)

1. **Build and run the container:**
   ```bash
   docker build -t project-management-api .
   docker run -p 8000:8000 project-management-api
   ```

2. **Access the API:**
   - API Documentation: http://localhost:8000/docs
   - Alternative Docs: http://localhost:8000/redoc
   - Health Check: http://localhost:8000/api/v1/health

### Local Development

1. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application:**
   ```bash
   python app.py
   ```

## API Overview

### Authentication
- `POST /api/v1/auth/login` - User authentication with JWT token response

### User Management
- `GET /api/v1/users` - List users with filtering and pagination
- `POST /api/v1/users` - Create new user
- `GET /api/v1/users/{id}` - Get user details
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Soft delete user

### Project Management
- `GET /api/v1/projects` - List projects with filtering and pagination
- `POST /api/v1/projects` - Create new project
- `GET /api/v1/projects/{id}` - Get project details
- `PUT /api/v1/projects/{id}` - Update project
- `DELETE /api/v1/projects/{id}` - Soft delete project

### Task Management
- `GET /api/v1/tasks` - List tasks with filtering and pagination
- `POST /api/v1/tasks` - Create new task
- `GET /api/v1/tasks/{id}` - Get task details
- `PUT /api/v1/tasks/{id}` - Update task
- `DELETE /api/v1/tasks/{id}` - Soft delete task

### Document Management
- `GET /api/v1/documents` - List documents with filtering and pagination
- `POST /api/v1/documents` - Create new document
- `GET /api/v1/documents/{id}` - Get document details
- `PUT /api/v1/documents/{id}` - Update document
- `DELETE /api/v1/documents/{id}` - Soft delete document

## Sample Data

The application includes comprehensive seed data:

### Users
- **John Admin** (admin@example.com) - Administrator
- **Sarah Manager** (sarah@example.com) - Project Manager
- **Mike Developer** (mike@example.com) - Developer
- **Lisa Designer** (lisa@example.com) - Designer

All users have the password format: `{firstname}123` (e.g., admin123, sarah123)

### Projects
- **E-commerce Platform** - Active high-priority project with React/FastAPI stack
- **Mobile App MVP** - Planning phase cross-platform mobile application
- **Analytics Dashboard** - Completed business intelligence dashboard

### Sample Login
```bash
curl -X POST "http://localhost:8000/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "password": "admin123"}'
```

## Architecture

- **Framework**: FastAPI with Pydantic v2 for request/response validation
- **Storage**: In-memory dictionary storage (no external database required)
- **Authentication**: Mock JWT token system for development
- **CORS**: Configured for cross-origin requests
- **Static Files**: Supports React SPA hosting

## Configuration

Environment variables can be set in a `.env` file:
- `APP_BASE_PATH`: Base path for API routes (default: "")
- `DEBUG`: Enable debug mode (default: true)
- `LOG_LEVEL`: Logging level (default: info)

## Development Notes

- All data is stored in-memory and will be reset on application restart
- UUIDs are used for all entity identifiers
- Soft delete functionality is implemented for all entities
- Comprehensive validation and error handling throughout the API
- Date arithmetic uses proper timedelta calculations

## OpenAPI Specification

The complete OpenAPI 3.0 specification is available at `/docs` when the application is running, providing interactive API documentation and testing capabilities.