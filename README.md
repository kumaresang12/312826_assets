# Student Records & Attendance Management System

API for managing student records, attendance tracking, and analytics dashboards.

## Features

- **Student Management**: Create, read, update, delete student records
- **Course Management**: Manage courses with capacity limits
- **Enrollment System**: Enroll/unenroll students in courses
- **Attendance Tracking**: Record and manage attendance with various statuses
- **Bulk Attendance**: Record attendance for multiple students at once
- **Analytics Dashboard**: View summary statistics and at-risk students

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
docker build -t student-attendance-system .
```

2. Run the container:
```bash
docker run -p 8000:8000 student-attendance-system
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Students
- `GET /api/v1/students` - List all students (with filtering and pagination)
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{student_id}` - Get a specific student
- `PUT /api/v1/students/{student_id}` - Update a student
- `DELETE /api/v1/students/{student_id}` - Delete a student

### Courses
- `GET /api/v1/courses` - List all courses (with filtering and pagination)
- `POST /api/v1/courses` - Create a new course
- `GET /api/v1/courses/{course_id}` - Get a specific course
- `PUT /api/v1/courses/{course_id}` - Update a course
- `DELETE /api/v1/courses/{course_id}` - Delete a course

### Enrollments
- `GET /api/v1/courses/{course_id}/enrollments` - List enrolled students
- `POST /api/v1/courses/{course_id}/enrollments` - Enroll a student
- `DELETE /api/v1/enrollments/{enrollment_id}` - Unenroll a student

### Attendance
- `GET /api/v1/attendance` - List attendance records (with filtering)
- `POST /api/v1/attendance` - Record attendance
- `GET /api/v1/attendance/{attendance_id}` - Get an attendance record
- `PUT /api/v1/attendance/{attendance_id}` - Update an attendance record
- `DELETE /api/v1/attendance/{attendance_id}` - Delete an attendance record
- `POST /api/v1/attendance/bulk` - Bulk create attendance records

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics
- `GET /api/v1/dashboard/at-risk-students` - Get at-risk students list

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses an in-memory data store. Data will be reset when the application restarts. Sample data is automatically seeded on startup.

## Attendance Statuses

- `present` - Student attended the class
- `absent` - Student did not attend
- `late` - Student arrived late
- `excused` - Excused absence
- `sick` - Absent due to illness

## Student Statuses

- `active` - Currently enrolled
- `inactive` - Not currently active
- `graduated` - Completed program
- `withdrawn` - Left the institution

## Course Statuses

- `active` - Currently running
- `inactive` - Not currently offered
- `completed` - Course has ended