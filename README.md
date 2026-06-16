# Student Records & Attendance Management System

API for managing student records, attendance tracking, and analytics.

## Features

- **Student Management**: Create, read, update, delete student records
- **Course Management**: Manage courses with enrollment limits
- **Enrollment Management**: Track student enrollments in courses
- **Attendance Tracking**: Record and manage attendance with bulk operations
- **Analytics Dashboard**: View statistics and identify at-risk students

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
docker build -t student-records-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 student-records-api
```

## API Documentation

Once running, access the interactive API documentation:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Students
- `GET /api/v1/students` - List all students (with filtering & pagination)
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{student_id}` - Get a specific student
- `PUT /api/v1/students/{student_id}` - Update a student
- `DELETE /api/v1/students/{student_id}` - Delete a student

### Courses
- `GET /api/v1/courses` - List all courses (with filtering & pagination)
- `POST /api/v1/courses` - Create a new course
- `GET /api/v1/courses/{course_id}` - Get a specific course
- `PUT /api/v1/courses/{course_id}` - Update a course
- `DELETE /api/v1/courses/{course_id}` - Delete a course

### Enrollments
- `GET /api/v1/enrollments` - List all enrollments (with filtering & pagination)
- `POST /api/v1/enrollments` - Create a new enrollment
- `GET /api/v1/enrollments/{enrollment_id}` - Get a specific enrollment
- `PUT /api/v1/enrollments/{enrollment_id}` - Update an enrollment
- `DELETE /api/v1/enrollments/{enrollment_id}` - Delete an enrollment

### Attendance
- `GET /api/v1/attendance` - List attendance records (with filtering & pagination)
- `POST /api/v1/attendance` - Record attendance
- `GET /api/v1/attendance/{attendance_id}` - Get a specific attendance record
- `PUT /api/v1/attendance/{attendance_id}` - Update attendance
- `DELETE /api/v1/attendance/{attendance_id}` - Delete attendance record
- `POST /api/v1/attendance/bulk` - Bulk create attendance records

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/at-risk-students` - Get students below attendance threshold

## Data Storage

This application uses an in-memory data store. All data is lost when the application restarts. Sample data is seeded automatically on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)