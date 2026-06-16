# Student Records & Attendance Management System API

API for managing student records, attendance tracking, and analytics.

## Features

- **Student Management**: CRUD operations for student records
- **Course Management**: CRUD operations for courses
- **Enrollment Management**: Enroll students in courses
- **Attendance Tracking**: Record and manage attendance for students
- **Dashboard & Analytics**: View statistics and identify at-risk students
- **Reporting**: Generate attendance summary reports

## Quick Start

### Using Docker

```bash
docker build -t student-attendance-api .
docker run -p 8000:8000 student-attendance-api
```

### Using Python

```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

## API Documentation

Once the server is running, access the interactive API documentation:

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Students
- `GET /api/v1/students` - List all students with filtering and pagination
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{student_id}` - Get student by ID
- `PUT /api/v1/students/{student_id}` - Update student
- `DELETE /api/v1/students/{student_id}` - Delete student

### Courses
- `GET /api/v1/courses` - List all courses with filtering and pagination
- `POST /api/v1/courses` - Create a new course
- `GET /api/v1/courses/{course_id}` - Get course by ID
- `PUT /api/v1/courses/{course_id}` - Update course
- `DELETE /api/v1/courses/{course_id}` - Delete course

### Enrollments
- `GET /api/v1/enrollments` - List enrollments with filtering
- `POST /api/v1/enrollments` - Enroll a student in a course
- `DELETE /api/v1/enrollments/{enrollment_id}` - Remove enrollment

### Attendance
- `GET /api/v1/attendance` - List attendance records with filtering
- `POST /api/v1/attendance` - Record attendance
- `GET /api/v1/attendance/{attendance_id}` - Get attendance record
- `PUT /api/v1/attendance/{attendance_id}` - Update attendance record
- `DELETE /api/v1/attendance/{attendance_id}` - Delete attendance record
- `POST /api/v1/attendance/bulk` - Bulk attendance recording

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/at-risk-students` - Get at-risk students list

### Reports
- `GET /api/v1/reports/attendance-summary` - Get attendance summary report

## Data Storage

This application uses an in-memory data store. Data is seeded on startup with sample records and will be reset when the server restarts.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |

## License

MIT License