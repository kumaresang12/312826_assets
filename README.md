# Student Onboarding Platform API

API for student registration, onboarding workflow, course enrollment, and document management.

## Features

- **Student Management**: Register, update, and manage student accounts
- **Profile Management**: Detailed student profile information
- **Onboarding Workflow**: Step-by-step onboarding process with progress tracking
- **Course Management**: Create and manage courses with enrollment capacity
- **Enrollment System**: Student course enrollment with progress tracking
- **Document Management**: Upload and verify student documents
- **Dashboard Statistics**: Aggregate metrics for platform overview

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

The API will be available at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t student-onboarding-platform .
```

2. Run the container:
```bash
docker run -p 8000:8000 student-onboarding-platform
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Students
- `GET /api/v1/students` - List all students (with filtering, sorting, pagination)
- `POST /api/v1/students` - Register a new student
- `GET /api/v1/students/{student_id}` - Get student details
- `PUT /api/v1/students/{student_id}` - Update student information
- `DELETE /api/v1/students/{student_id}` - Delete a student

### Student Profiles
- `GET /api/v1/students/{student_id}/profile` - Get student profile
- `PUT /api/v1/students/{student_id}/profile` - Update student profile

### Onboarding Steps
- `GET /api/v1/onboarding-steps` - List all onboarding steps
- `POST /api/v1/onboarding-steps` - Create an onboarding step
- `GET /api/v1/onboarding-steps/{step_id}` - Get step details
- `PUT /api/v1/onboarding-steps/{step_id}` - Update a step
- `DELETE /api/v1/onboarding-steps/{step_id}` - Delete a step

### Onboarding Progress
- `GET /api/v1/students/{student_id}/onboarding-progress` - Get student's progress
- `PUT /api/v1/students/{student_id}/onboarding-progress/{step_id}` - Update progress

### Courses
- `GET /api/v1/courses` - List all courses
- `POST /api/v1/courses` - Create a new course
- `GET /api/v1/courses/{course_id}` - Get course details
- `PUT /api/v1/courses/{course_id}` - Update a course
- `DELETE /api/v1/courses/{course_id}` - Delete a course

### Enrollments
- `GET /api/v1/enrollments` - List all enrollments
- `POST /api/v1/enrollments` - Create an enrollment
- `GET /api/v1/enrollments/{enrollment_id}` - Get enrollment details
- `PUT /api/v1/enrollments/{enrollment_id}` - Update an enrollment
- `DELETE /api/v1/enrollments/{enrollment_id}` - Delete an enrollment

### Documents
- `GET /api/v1/documents` - List all documents
- `POST /api/v1/documents` - Upload a document
- `GET /api/v1/documents/{document_id}` - Get document details
- `PUT /api/v1/documents/{document_id}` - Update document verification
- `DELETE /api/v1/documents/{document_id}` - Delete a document

### Dashboard
- `GET /api/v1/dashboard/stats` - Get platform statistics

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses an in-memory data store. Data is seeded on startup with sample students, courses, onboarding steps, enrollments, and documents. All data is lost when the application restarts.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (e.g., `/app`)