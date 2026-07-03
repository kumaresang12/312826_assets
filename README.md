# Student Onboarding Platform API

API for centralized student onboarding portal with multi-platform access. This FastAPI application provides endpoints for managing students, onboarding tasks, documents, and notifications.

## Features

- **Student Management**: Create and manage student profiles with progress tracking
- **Task Management**: Assign and track onboarding tasks with due dates and priorities
- **Document Management**: Handle document uploads and verification workflow
- **Notification System**: Send notifications across multiple channels (email, SMS, push, in-app)
- **Multi-language Support**: Support for 8 languages (en, es, zh, fr, ar, vi, ko, pt)
- **Progress Tracking**: Automatic calculation of student onboarding progress

## Quick Start

### Using Docker (Recommended)

1. Build and run the container:
```bash
docker build -t student-onboarding-api .
docker run -p 8000:8000 student-onboarding-api
```

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Start the server:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **OpenAPI Spec**: `http://localhost:8000/docs` (Swagger UI)
- **ReDoc**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Endpoints

### Students
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Create new student
- `GET /api/v1/students/{id}` - Get student by ID
- `PUT /api/v1/students/{id}` - Update student

### Tasks
- `GET /api/v1/tasks` - List onboarding tasks
- `POST /api/v1/tasks` - Create new task
- `GET /api/v1/tasks/{id}` - Get task by ID
- `PUT /api/v1/tasks/{id}` - Update task
- `DELETE /api/v1/tasks/{id}` - Delete task

### Documents
- `GET /api/v1/documents` - List documents
- `POST /api/v1/documents` - Create document record
- `GET /api/v1/documents/{id}` - Get document by ID
- `PUT /api/v1/documents/{id}` - Update document
- `DELETE /api/v1/documents/{id}` - Delete document

### Notifications
- `GET /api/v1/notifications` - List notifications
- `POST /api/v1/notifications` - Create notification
- `PUT /api/v1/notifications/{id}` - Update notification status

## Data Models

### Student Statuses
- `pending` - Initial application received
- `in_progress` - Actively completing onboarding
- `completed` - Onboarding finished
- `blocked` - Process halted due to issues

### Task Categories
- `enrollment` - Registration and course selection
- `documents` - Required document submission
- `financial_aid` - Financial assistance applications
- `orientation` - Orientation activities

### Document Types
- `transcript` - Academic transcripts
- `id_document` - Government-issued identification
- `financial` - Financial aid documentation
- `medical` - Health and immunization records
- `other` - Miscellaneous documents

### Notification Channels
- `email` - Email notifications
- `sms` - Text message alerts
- `push` - Mobile push notifications
- `in_app` - In-application notifications

## Features

- **In-Memory Storage**: Uses Python dictionaries for data persistence during application lifecycle
- **Auto-Generated IDs**: Students get sequential IDs (STU-000001, STU-000002, etc.)
- **Progress Calculation**: Automatic progress percentage based on completed tasks
- **Overdue Detection**: Tasks automatically marked as overdue based on due dates
- **Email Uniqueness**: Enforced unique email addresses for students
- **Timestamp Tracking**: Automatic created_at and updated_at timestamps
- **Sample Data**: Pre-loaded with realistic sample data for testing

## Configuration

Set environment variables in `.env` file:

```env
APP_BASE_PATH=         # Optional base path for reverse proxy deployments
DEBUG=false           # Enable debug mode
ENVIRONMENT=production # Environment name
```

## Development

The application uses:
- **FastAPI** for the web framework
- **Pydantic v2** for data validation
- **In-memory storage** for simplicity (no database required)
- **Uvicorn** as the ASGI server

## Deployment

The included Dockerfile creates a production-ready container:
- Based on Python 3.11 slim image
- Optimized for container environments
- Runs on port 8000 by default
- No external dependencies required

## License

This project is provided as-is for educational and development purposes.