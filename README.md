# Student Onboarding Portal API

API for managing student onboarding, document uploads, and compliance tracking.

## Features

- **Student Management**: Create, read, update, and delete student profiles
- **Document Management**: Upload, review, and track compliance documents
- **Task Management**: Create and manage onboarding tasks with dependencies
- **Notifications**: System-generated and manual notifications for students
- **Dashboard**: Real-time statistics and progress tracking

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the application:
```bash
python app.py
```

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t student-onboarding-portal .
```

2. Run the container:
```bash
docker run -p 8000:8000 student-onboarding-portal
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Students
- `GET /api/v1/students` - List all students (with filtering and pagination)
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{student_id}` - Get student by ID
- `PUT /api/v1/students/{student_id}` - Update student
- `DELETE /api/v1/students/{student_id}` - Delete student

### Documents
- `GET /api/v1/documents` - List all documents (with filtering)
- `POST /api/v1/documents` - Upload a new document
- `GET /api/v1/documents/{document_id}` - Get document by ID
- `PUT /api/v1/documents/{document_id}` - Update document metadata
- `DELETE /api/v1/documents/{document_id}` - Delete document
- `POST /api/v1/documents/{document_id}/review` - Approve or reject a document

### Tasks
- `GET /api/v1/tasks` - List onboarding tasks (with filtering)
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task by ID
- `PUT /api/v1/tasks/{task_id}` - Update task
- `DELETE /api/v1/tasks/{task_id}` - Delete task

### Notifications
- `GET /api/v1/notifications` - List notifications (with filtering)
- `POST /api/v1/notifications` - Create a notification
- `GET /api/v1/notifications/{notification_id}` - Get notification by ID
- `PUT /api/v1/notifications/{notification_id}` - Mark as read/unread
- `DELETE /api/v1/notifications/{notification_id}` - Delete notification

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Data Storage

This application uses an in-memory data store. All data is lost when the application restarts. Sample data is automatically seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)