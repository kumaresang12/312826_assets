# Employee Onboarding Platform API

Complete onboarding platform with HR system integrations and workflow automation.

## Features

- **Employee Management**: Complete CRUD operations for employee records with hierarchy support
- **Onboarding Tasks**: Task management system with categories, priorities, and workflow integration
- **Workflow Templates**: Reusable onboarding workflows for different departments and roles
- **Dashboard Analytics**: Real-time statistics and metrics for onboarding progress
- **Search & Filtering**: Advanced filtering and search capabilities across all entities
- **Progress Tracking**: Automated calculation of onboarding completion percentages

## Quick Start

### Using Docker

```bash
# Build and run with Docker
docker build -t employee-onboarding-platform .
docker run -p 8000:8000 employee-onboarding-platform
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
- **Interactive API Docs**: http://localhost:8000/docs
- **OpenAPI JSON**: http://localhost:8000/openapi.json
- **Health Check**: http://localhost:8000/api/v1/health

## Core Endpoints

### Employees
- `GET /api/v1/employees` - List employees with filtering and search
- `POST /api/v1/employees` - Create new employee
- `GET /api/v1/employees/{id}` - Get employee details
- `PUT /api/v1/employees/{id}` - Update employee
- `DELETE /api/v1/employees/{id}` - Soft delete employee

### Onboarding Tasks
- `GET /api/v1/onboarding-tasks` - List tasks with filtering
- `POST /api/v1/onboarding-tasks` - Create new task
- `GET /api/v1/onboarding-tasks/{id}` - Get task details
- `PUT /api/v1/onboarding-tasks/{id}` - Update task
- `PATCH /api/v1/onboarding-tasks/{id}/complete` - Mark task completed
- `DELETE /api/v1/onboarding-tasks/{id}` - Delete task

### Workflows
- `GET /api/v1/workflows` - List workflow templates
- `POST /api/v1/workflows` - Create new workflow
- `GET /api/v1/workflows/{id}` - Get workflow details
- `PUT /api/v1/workflows/{id}` - Update workflow
- `DELETE /api/v1/workflows/{id}` - Delete workflow

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics and metrics

## Data Model

### Employee
- Supports full employee hierarchy with manager relationships
- Auto-generated employee numbers (EMP-XXXX format)
- Tracks onboarding progress percentage
- Multiple employee types and statuses

### Onboarding Task
- Categorized tasks (HR, IT, Facilities, Training, Documentation)
- Priority levels and due date tracking
- Automatic overdue detection
- Links to employees, assignees, and workflows

### Workflow
- Reusable templates for different departments/roles
- JSON-based task templates
- Usage tracking and active/inactive states

## Environment Variables

- `APP_BASE_PATH`: Base path prefix for all routes (default: "")
- `DEBUG`: Enable debug mode (default: false)

## Architecture

- **FastAPI**: Modern Python web framework with automatic OpenAPI documentation
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: No external database dependencies
- **Docker Ready**: Production-ready containerization

## Sample Data

The application automatically seeds with sample data including:
- 5 employees across different departments
- 3 workflow templates
- 7 onboarding tasks in various states
- Manager-employee relationships
- Completed and overdue task examples

## Development

The application uses an in-memory data store that persists for the lifetime of the process. All data is reset when the application restarts. For production use, you would typically replace the in-memory storage with a persistent database.

### Key Features

- **Automatic Progress Calculation**: Employee onboarding progress is automatically calculated based on task completion
- **Relationship Validation**: All foreign key relationships are validated
- **Overdue Detection**: Tasks automatically marked as overdue when past due date
- **Manager Hierarchy**: Supports employee-manager relationships with name resolution
- **Audit Fields**: All entities include created_at and updated_at timestamps