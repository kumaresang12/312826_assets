# HRIS-LMS Integration API

API for managing course assignments, due dates, learner reminders, and manager escalations in an HRIS-LMS integration system.

## Features

- **Employee Management**: Create, read, update, and delete employee records with department and manager hierarchy
- **Course Management**: Manage compliance courses with configurable due date offsets
- **Enrollment Management**: Track employee course enrollments with completion status and due dates
- **Batch Operations**: Support for bulk enrollment operations
- **Dashboard Metrics**: Real-time completion rates and overdue tracking by course and department
- **Escalation Management**: Automated escalation tracking for overdue courses with manager notifications

## Quick Start

### Using Docker

1. Build and run the container:
```bash
docker build -t hris-lms-api .
docker run -p 8000:8000 hris-lms-api
```

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the development server:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, visit:
- **Interactive API docs**: http://localhost:8000/docs
- **ReDoc documentation**: http://localhost:8000/redoc
- **OpenAPI schema**: http://localhost:8000/openapi.json

## Core Endpoints

### Employee Management
- `GET /api/v1/employees` - List employees with filtering and pagination
- `POST /api/v1/employees` - Create new employee
- `GET /api/v1/employees/{id}` - Get employee by ID
- `PUT /api/v1/employees/{id}` - Update employee
- `DELETE /api/v1/employees/{id}` - Soft delete employee

### Course Management
- `GET /api/v1/courses` - List courses with search and pagination
- `POST /api/v1/courses` - Create new course
- `GET /api/v1/courses/{id}` - Get course by ID
- `PUT /api/v1/courses/{id}` - Update course

### Enrollment Management
- `GET /api/v1/enrollments` - List enrollments with filtering
- `POST /api/v1/enrollments` - Create single enrollment
- `POST /api/v1/enrollments/batch` - Batch enrollment creation
- `GET /api/v1/enrollments/{id}` - Get enrollment details
- `PUT /api/v1/enrollments/{id}` - Update enrollment status

### Dashboard & Analytics
- `GET /api/v1/dashboard/metrics` - Get completion metrics and analytics

### Escalation Management
- `GET /api/v1/escalations` - List manager escalations
- `GET /api/v1/escalations/{id}` - Get escalation details
- `PUT /api/v1/escalations/{id}` - Update escalation status

## Data Model

### Employee
- Personal information (name, email, employee ID)
- Organizational data (department, job role, manager)
- Employment status and dates

### Course
- Course metadata (code, name, description)
- Due date offset for automatic deadline calculation
- Mandatory/optional designation

### Enrollment
- Links employees to courses
- Tracks completion status and progress
- Automatic overdue detection
- Scoring support

### Escalation
- Multi-level escalation system (1-4 levels)
- Manager email notifications
- Status tracking (pending/acknowledged/resolved)

## Business Logic

### Enrollment Rules
- Prevents duplicate enrollments (employee + course combination)
- Validates employee and course existence
- Calculates due dates based on course offset
- Automatic overdue status updates

### Manager Hierarchy
- Employees can have manager relationships via email
- Manager validation during employee creation/updates
- Escalation routing to appropriate managers

### Completion Tracking
- Four status levels: not_started, in_progress, completed, overdue
- Automatic overdue detection based on due dates
- Optional scoring (0-100) for completed courses

## Sample Data

The application includes realistic sample data:
- 5 employees across Engineering, Marketing, and HR departments
- 4 courses including security, compliance, and safety training
- Various enrollment scenarios including overdue cases
- Sample escalations for testing manager workflows

## Configuration

Set environment variables via `.env` file:
```
APP_BASE_PATH=""  # Optional base path for deployment
```

## Architecture

- **FastAPI** backend with automatic OpenAPI documentation
- **In-memory storage** using Python dictionaries (no external database required)
- **Pydantic** models for request/response validation
- **CORS** enabled for frontend integration
- **Static file serving** for SPA deployment

## Development

The application uses a clean architecture with:
- `src/main.py` - FastAPI application and configuration
- `src/routes/api.py` - HTTP route handlers
- `src/services/core.py` - Business logic and data operations
- `src/schemas.py` - Pydantic request/response models
- `src/database.py` - In-memory storage management

## Health Check

Use `GET /api/v1/health` to verify service status.