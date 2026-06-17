# Student Onboarding API

API for student onboarding application with profile management, document uploads, and orientation tracking.

## Features

- **Student Management**: Create, update, and manage student profiles with comprehensive information
- **Document Management**: Upload and track required documents (ID cards, transcripts, vaccination records, etc.)
- **Orientation Modules**: Create and manage orientation content with videos and quizzes
- **Progress Tracking**: Track student progress through orientation modules
- **Dashboard Statistics**: View overall onboarding statistics and completion rates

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
   docker build -t student-onboarding-api .
   ```

2. Run the container:
   ```bash
   docker run -p 8000:8000 student-onboarding-api
   ```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Students
- `GET /api/v1/students` - List all students (with filtering, sorting, pagination)
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{student_id}` - Get student details
- `PUT /api/v1/students/{student_id}` - Update student
- `DELETE /api/v1/students/{student_id}` - Delete student

### Documents
- `GET /api/v1/documents` - List all documents
- `POST /api/v1/documents` - Upload a new document
- `GET /api/v1/documents/{document_id}` - Get document details
- `PUT /api/v1/documents/{document_id}` - Update document status
- `DELETE /api/v1/documents/{document_id}` - Delete document

### Orientation Modules
- `GET /api/v1/orientation-modules` - List all modules
- `POST /api/v1/orientation-modules` - Create a new module
- `GET /api/v1/orientation-modules/{module_id}` - Get module details
- `PUT /api/v1/orientation-modules/{module_id}` - Update module
- `DELETE /api/v1/orientation-modules/{module_id}` - Delete module

### Student Progress
- `GET /api/v1/student-progress` - List progress records
- `POST /api/v1/student-progress` - Initialize progress for a student/module
- `GET /api/v1/student-progress/{progress_id}` - Get progress details
- `PUT /api/v1/student-progress/{progress_id}` - Update progress

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses in-memory storage for simplicity. Data persists only while the application is running and resets on restart. Sample data is seeded automatically on startup.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path for all routes | (empty) |