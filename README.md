# Student Management System API

API for student records management, attendance tracking, and analytics.

## Features

- **Student Management**: Create, read, update, and delete student records
- **Course Management**: Manage courses with enrollment tracking
- **Enrollment System**: Enroll students in courses with capacity management
- **Attendance Tracking**: Record and manage attendance with bulk operations
- **Dashboard & Analytics**: View statistics, at-risk students, and course attendance summaries

## Quick Start

### Using Docker

```bash
docker build -t student-management-api .
docker run -p 8000:8000 student-management-api
```

### Using Python directly

```bash
pip install -r requirements.txt
python app.py
```

## API Documentation

Once running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Students
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{student_id}` - Get student by ID
- `PUT /api/v1/students/{student_id}` - Update student
- `DELETE /api/v1/students/{student_id}` - Delete student

### Courses
- `GET /api/v1/courses` - List courses with filtering
- `POST /api/v1/courses` - Create a new course
- `GET /api/v1/courses/{course_id}` - Get course by ID
- `PUT /api/v1/courses/{course_id}` - Update course
- `DELETE /api/v1/courses/{course_id}` - Delete course

### Enrollments
- `GET /api/v1/courses/{course_id}/enrollments` - List course enrollments
- `POST /api/v1/courses/{course_id}/enrollments` - Enroll student in course
- `DELETE /api/v1/enrollments/{enrollment_id}` - Remove enrollment

### Attendance
- `GET /api/v1/attendance` - List attendance records
- `POST /api/v1/attendance` - Record attendance
- `POST /api/v1/attendance/bulk` - Bulk record attendance
- `GET /api/v1/attendance/{attendance_id}` - Get attendance record
- `PUT /api/v1/attendance/{attendance_id}` - Update attendance
- `DELETE /api/v1/attendance/{attendance_id}` - Delete attendance

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/at-risk-students` - Get at-risk students
- `GET /api/v1/dashboard/course-attendance` - Get course attendance summary

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | `` (empty) |

## Data Storage

This application uses in-memory storage. All data is reset when the application restarts. Sample data is automatically seeded on startup.

## Sample Data

The application starts with sample data including:
- 5 students across different programs
- 4 courses from various departments
- Enrollments linking students to courses
- Attendance records for the past week