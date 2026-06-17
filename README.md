# Student Onboarding Portal API

API for managing student onboarding, document uploads, and task tracking.

## Features

- **Student Management**: Create, read, update, and delete student records
- **Document Management**: Upload and manage student documents with verification workflow
- **Task Tracking**: Assign and track onboarding tasks for students
- **Dashboard Statistics**: Get aggregated statistics for the onboarding process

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

The API will be available at `http://localhost:8000`.

### Using Docker

1. Build the image:
```bash
docker build -t student-onboarding-portal .
```

2. Run the container:
```bash
docker run -p 8000:8000 student-onboarding-portal
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Students
- `GET /api/v1/students` - List all students (with filtering and pagination)
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{student_id}` - Get student details
- `PUT /api/v1/students/{student_id}` - Update student information
- `DELETE /api/v1/students/{student_id}` - Delete a student

### Documents
- `GET /api/v1/documents` - List all documents (with filtering and pagination)
- `POST /api/v1/documents` - Upload a new document
- `GET /api/v1/documents/{document_id}` - Get document details
- `PUT /api/v1/documents/{document_id}` - Update document information
- `DELETE /api/v1/documents/{document_id}` - Delete a document
- `POST /api/v1/documents/{document_id}/verify` - Verify or reject a document

### Tasks
- `GET /api/v1/tasks` - List all tasks (with filtering and pagination)
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PUT /api/v1/tasks/{task_id}` - Update task information
- `DELETE /api/v1/tasks/{task_id}` - Delete a task

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Data Models

### Student Status Values
- `pending` - Awaiting initial onboarding steps
- `in_progress` - Currently completing onboarding
- `completed` - All onboarding steps finished
- `on_hold` - Onboarding paused

### Document Types
- `government_id` - Government-issued identification
- `transcript` - Academic transcript
- `proof_of_address` - Proof of residency
- `vaccination_record` - Immunization records
- `other` - Other document types

### Document Verification Status
- `pending` - Awaiting review
- `verified` - Document approved
- `rejected` - Document rejected

### Task Status Values
- `not_started` - Task not yet begun
- `in_progress` - Task currently being worked on
- `completed` - Task finished
- `blocked` - Task cannot proceed

### Task Categories
- `document` - Document submission task
- `form` - Form completion task
- `orientation` - Orientation attendance
- `payment` - Payment required
- `other` - Other task types

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)

## Sample Data

The application comes pre-seeded with sample data including:
- 4 sample students in various onboarding stages
- Multiple documents with different verification statuses
- Several tasks with various due dates and completion statuses