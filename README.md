# Student Attendance Tracking System API

API for tracking student attendance, managing classes, and generating reports.

## Features

- **Student Management**: CRUD operations for students with filtering, sorting, and pagination
- **Class Management**: Manage classes with course codes, teachers, and schedules
- **Enrollment Management**: Enroll and unenroll students from classes
- **Attendance Tracking**: Record individual or bulk attendance with status tracking
- **Dashboard Statistics**: View real-time attendance statistics
- **Attendance Reports**: Generate summary reports in JSON or CSV format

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

### Using Docker

1. Build the image:
```bash
docker build -t student-attendance-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 student-attendance-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Students
- `GET /api/v1/students` - List all students (with filtering and pagination)
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{student_id}` - Get student by ID
- `PUT /api/v1/students/{student_id}` - Update student
- `DELETE /api/v1/students/{student_id}` - Delete student

### Classes
- `GET /api/v1/classes` - List all classes
- `POST /api/v1/classes` - Create a new class
- `GET /api/v1/classes/{class_id}` - Get class by ID
- `PUT /api/v1/classes/{class_id}` - Update class
- `DELETE /api/v1/classes/{class_id}` - Delete class
- `GET /api/v1/classes/{class_id}/students` - Get enrolled students
- `POST /api/v1/classes/{class_id}/students` - Enroll a student
- `DELETE /api/v1/classes/{class_id}/students/{student_id}` - Unenroll a student

### Attendance
- `GET /api/v1/attendance` - List attendance records
- `POST /api/v1/attendance` - Create attendance record
- `POST /api/v1/attendance/bulk` - Create bulk attendance records
- `GET /api/v1/attendance/{attendance_id}` - Get attendance record
- `PUT /api/v1/attendance/{attendance_id}` - Update attendance record
- `DELETE /api/v1/attendance/{attendance_id}` - Delete attendance record

### Dashboard & Reports
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/reports/attendance-summary` - Generate attendance summary report

## API Documentation

Once running, access the interactive API documentation:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Student
- `id`: UUID (auto-generated)
- `student_number`: Auto-generated (STU-NNNN)
- `full_name`: Student's full name
- `email`: Unique email address
- `phone`: Contact phone
- `grade_level`: 9, 10, 11, or 12
- `status`: active, inactive, graduated, transferred

### Class
- `id`: UUID (auto-generated)
- `class_name`: Name of the class
- `course_code`: Unique course identifier
- `teacher_name`: Teacher's name
- `schedule`: Class schedule
- `academic_period`: Academic term/year
- `room_number`: Classroom location

### Attendance
- `id`: UUID (auto-generated)
- `student_id`: Reference to student
- `class_id`: Reference to class
- `date`: Attendance date
- `status`: present, absent, late, excused
- `time_in`: Check-in time
- `notes`: Additional notes