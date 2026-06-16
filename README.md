# Student Record Management System API

API for managing student records, attendance tracking, and academic information.

## Features

- **Department Management**: Create, update, delete, and list departments
- **Student Management**: Complete CRUD operations for student records with filtering and pagination
- **Course Management**: Manage courses with enrollment tracking
- **Enrollment System**: Enroll students in courses with capacity management
- **Attendance Tracking**: Record and track student attendance with bulk creation support
- **Dashboard**: View statistics, attendance trends, and at-risk students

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
docker build -t student-record-management .
```

2. Run the container:
```bash
docker run -p 8000:8000 student-record-management
```

## API Documentation

- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Departments
- `GET /api/v1/departments` - List departments
- `POST /api/v1/departments` - Create department
- `GET /api/v1/departments/{id}` - Get department
- `PUT /api/v1/departments/{id}` - Update department
- `DELETE /api/v1/departments/{id}` - Delete department

### Students
- `GET /api/v1/students` - List students (with filtering, sorting, pagination)
- `POST /api/v1/students` - Create student
- `GET /api/v1/students/{id}` - Get student
- `PUT /api/v1/students/{id}` - Update student
- `DELETE /api/v1/students/{id}` - Delete student

### Courses
- `GET /api/v1/courses` - List courses (with filtering, sorting, pagination)
- `POST /api/v1/courses` - Create course
- `GET /api/v1/courses/{id}` - Get course
- `PUT /api/v1/courses/{id}` - Update course
- `DELETE /api/v1/courses/{id}` - Delete course
- `GET /api/v1/courses/{id}/enrollments` - List course enrollments
- `POST /api/v1/courses/{id}/enrollments` - Enroll student

### Enrollments
- `PUT /api/v1/enrollments/{id}` - Update enrollment (grade/status)
- `DELETE /api/v1/enrollments/{id}` - Remove enrollment

### Attendance
- `GET /api/v1/attendance` - List attendance records
- `POST /api/v1/attendance` - Create attendance record
- `POST /api/v1/attendance/bulk` - Bulk create attendance
- `GET /api/v1/attendance/{id}` - Get attendance record
- `PUT /api/v1/attendance/{id}` - Update attendance record
- `DELETE /api/v1/attendance/{id}` - Delete attendance record

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/attendance-trends` - Get attendance trends
- `GET /api/v1/dashboard/at-risk-students` - Get at-risk students list

## Data Model

### Department
- `id`: UUID (auto-generated)
- `name`: String (required, unique)
- `code`: String (required, unique)
- `head_name`: String (optional)
- `description`: String (optional)

### Student
- `id`: UUID (auto-generated)
- `student_number`: String (auto-generated, format: STU-NNNNNN)
- `first_name`, `last_name`: String (required)
- `email`: String (required, unique)
- `date_of_birth`: Date (required)
- `department_id`: UUID (required, FK)
- `status`: active | inactive | graduated | suspended
- `academic_standing`: good | probation | warning | dismissed
- `gpa`: Decimal (0.00-4.00)

### Course
- `id`: UUID (auto-generated)
- `course_code`: String (unique per semester/year)
- `name`, `description`: String
- `department_id`: UUID (required, FK)
- `credits`: Integer (1-6)
- `semester`: fall | spring | summer
- `year`: Integer (2000-2100)
- `status`: active | completed | cancelled

### Enrollment
- `id`: UUID (auto-generated)
- `student_id`, `course_id`: UUID (FKs)
- `enrollment_date`: Date (auto-generated)
- `grade`: A, A-, B+, B, B-, C+, C, C-, D+, D, F, W, I
- `status`: enrolled | completed | dropped | withdrawn

### Attendance
- `id`: UUID (auto-generated)
- `student_id`, `course_id`: UUID (FKs)
- `date`: Date (required)
- `status`: present | absent | late | excused
- `check_in_time`: Time (optional)
- `notes`: String (optional)

## Environment Variables

- `APP_BASE_PATH`: Base path prefix for all routes (optional)