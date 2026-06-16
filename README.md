# Student Records & Attendance Management System

API for managing student records, attendance tracking, and analytics.

## Features

- **Student Management**: Create, read, update, and delete student records
- **Course Management**: Manage courses with departments, semesters, and capacity limits
- **Enrollment Management**: Enroll students in courses with capacity checks
- **Attendance Tracking**: Record and manage individual or bulk attendance
- **Dashboard & Analytics**: View statistics and identify at-risk students

## Quick Start

### Using Python directly

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

### Using Docker

```bash
# Build the image
docker build -t student-attendance-system .

# Run the container
docker run -p 8000:8000 student-attendance-system
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Students
- `GET /api/v1/students` - List all students (with filtering and pagination)
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{student_id}` - Get student details
- `PUT /api/v1/students/{student_id}` - Update a student
- `DELETE /api/v1/students/{student_id}` - Delete a student

### Courses
- `GET /api/v1/courses` - List all courses (with filtering and pagination)
- `POST /api/v1/courses` - Create a new course
- `GET /api/v1/courses/{course_id}` - Get course details
- `PUT /api/v1/courses/{course_id}` - Update a course
- `DELETE /api/v1/courses/{course_id}` - Delete a course

### Enrollments
- `GET /api/v1/courses/{course_id}/enrollments` - List course enrollments
- `POST /api/v1/courses/{course_id}/enrollments` - Enroll a student
- `DELETE /api/v1/enrollments/{enrollment_id}` - Remove enrollment

### Attendance
- `GET /api/v1/attendance` - List attendance records (with filtering)
- `POST /api/v1/attendance` - Record attendance
- `GET /api/v1/attendance/{attendance_id}` - Get attendance details
- `PUT /api/v1/attendance/{attendance_id}` - Update attendance
- `DELETE /api/v1/attendance/{attendance_id}` - Delete attendance
- `POST /api/v1/attendance/bulk` - Record bulk attendance

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/at-risk-students` - Get at-risk students

## API Documentation

Once running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Data Model

### Student
- Auto-generated student_id (STU-NNNNNN format)
- Status: active, inactive, graduated, suspended
- Computed attendance percentage

### Course
- Unique course codes
- Semesters: fall, spring, summer
- Status: active, inactive, completed
- Optional max student capacity

### Enrollment
- Links students to courses
- Unique constraint on student-course pair

### Attendance
- Status: present, absent, late, excused, sick
- Unique constraint on student-course-date