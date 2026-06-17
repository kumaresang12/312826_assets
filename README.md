# Student Onboarding API

API for student onboarding application with profile management, document uploads, and orientation tracking.

## Features

- **Student Management**: Create, read, update, and delete student profiles
- **Document Management**: Upload and track student documents with approval workflow
- **Orientation Modules**: Manage orientation content and requirements
- **Progress Tracking**: Track student progress through orientation modules
- **Dashboard Statistics**: Get aggregated statistics on onboarding status

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Clone the repository
2. Install dependencies:

```bash
pip install -r requirements.txt
```

3. Run the application:

```bash
python app.py
```

The API will be available at `http://localhost:8000`.

### Using Docker

Build and run with Docker:

```bash
docker build -t student-onboarding-api .
docker run -p 8000:8000 student-onboarding-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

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
- `PUT /api/v1/documents/{document_id}` - Update document status
- `DELETE /api/v1/documents/{document_id}` - Delete document

### Orientation Modules
- `GET /api/v1/orientation-modules` - List all modules
- `POST /api/v1/orientation-modules` - Create a new module
- `GET /api/v1/orientation-modules/{module_id}` - Get module by ID
- `PUT /api/v1/orientation-modules/{module_id}` - Update module
- `DELETE /api/v1/orientation-modules/{module_id}` - Delete module

### Student Progress
- `GET /api/v1/student-progress` - List progress records
- `POST /api/v1/student-progress` - Create progress record
- `GET /api/v1/student-progress/{progress_id}` - Get progress by ID
- `PUT /api/v1/student-progress/{progress_id}` - Update progress
- `DELETE /api/v1/student-progress/{progress_id}` - Delete progress

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | "" |

## Data Storage

This application uses an in-memory data store. Data will be reset when the application restarts. Sample data is automatically seeded on startup.