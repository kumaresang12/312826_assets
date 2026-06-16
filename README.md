# Student Management System API

API for student record management, attendance tracking, and real-time dashboards.

## Features

- **Student Management**: Create, read, update, and delete student records
- **Course Management**: Manage courses with capacity tracking
- **Attendance Tracking**: Record and monitor student attendance
- **Enrollment Management**: Handle student-course enrollments
- **Dashboard & Analytics**: Real-time statistics and at-risk student identification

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
docker build -t student-management-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 student-management-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Students
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{student_id}` - Get student by ID
- `PUT /api/v1/students/{student_id}` - Update student
- `DELETE /api/v1/students/{student_id}` - Delete student

### Courses
- `GET /api/v1/courses` - List courses with filtering and pagination
- `POST /api/v1/courses` - Create a new course
- `GET /api/v1/courses/{course_id}` - Get course by ID
- `PUT /api/v1/courses/{course_id}` - Update course
- `DELETE /api/v1/courses/{course_id}` - Delete course

### Attendance
- `GET /api/v1/attendance` - List attendance records with filtering
- `POST /api/v1/attendance` - Record attendance
- `GET /api/v1/attendance/{attendance_id}` - Get attendance record by ID
- `PUT /api/v1/attendance/{attendance_id}` - Update attendance record
- `DELETE /api/v1/attendance/{attendance_id}` - Delete attendance record

### Enrollments
- `GET /api/v1/enrollments` - List enrollments with filtering
- `POST /api/v1/enrollments` - Enroll a student in a course
- `GET /api/v1/enrollments/{enrollment_id}` - Get enrollment by ID
- `PUT /api/v1/enrollments/{enrollment_id}` - Update enrollment
- `DELETE /api/v1/enrollments/{enrollment_id}` - Delete enrollment

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/at-risk-students` - Get students with low attendance

## API Documentation

Once the application is running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses in-memory storage. Data will be reset when the application restarts. Sample data is automatically seeded on startup.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |