# Student Records & Attendance Management System API

API for managing student records, attendance tracking, and analytics dashboards with SIS integration support.

## Features

- **Student Management**: Create, read, update, and delete student records
- **Course Management**: Manage courses with enrollment limits and scheduling
- **Enrollment Tracking**: Enroll/unenroll students in courses
- **Attendance Recording**: Track attendance with various statuses (present, absent, late, excused, sick)
- **Bulk Attendance**: Record attendance for multiple students at once
- **Dashboard Analytics**: Overview metrics, at-risk students, attendance trends
- **Reports**: Generate attendance reports with filtering options
- **Audit Logging**: Track all changes with full audit trail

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

4. View API documentation at `http://localhost:8000/docs`

### Docker

1. Build the image:
```bash
docker build -t student-attendance-system .
```

2. Run the container:
```bash
docker run -p 8000:8000 student-attendance-system
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Students
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{student_id}` - Get student details
- `PUT /api/v1/students/{student_id}` - Update student
- `DELETE /api/v1/students/{student_id}` - Delete student
- `GET /api/v1/students/{student_id}/attendance` - Get student attendance history

### Courses
- `GET /api/v1/courses` - List courses with filtering
- `POST /api/v1/courses` - Create a new course
- `GET /api/v1/courses/{course_id}` - Get course details
- `PUT /api/v1/courses/{course_id}` - Update course
- `DELETE /api/v1/courses/{course_id}` - Delete course

### Enrollments
- `GET /api/v1/courses/{course_id}/enrollments` - List course enrollments
- `POST /api/v1/courses/{course_id}/enrollments` - Enroll student
- `DELETE /api/v1/enrollments/{enrollment_id}` - Unenroll student

### Attendance
- `GET /api/v1/attendance` - List attendance records
- `POST /api/v1/attendance` - Record attendance
- `POST /api/v1/attendance/bulk` - Record bulk attendance
- `GET /api/v1/attendance/{attendance_id}` - Get attendance record
- `PUT /api/v1/attendance/{attendance_id}` - Update attendance
- `DELETE /api/v1/attendance/{attendance_id}` - Delete attendance

### Dashboard
- `GET /api/v1/dashboard/overview` - Dashboard overview metrics
- `GET /api/v1/dashboard/at-risk-students` - At-risk students list
- `GET /api/v1/dashboard/attendance-trends` - Attendance trends
- `GET /api/v1/dashboard/course-performance` - Course performance metrics

### Reports
- `GET /api/v1/reports/attendance` - Generate attendance report

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)

## Data Storage

This application uses in-memory storage. Data persists only for the lifetime of the process. Sample data is seeded on startup for demonstration purposes.