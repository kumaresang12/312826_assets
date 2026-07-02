# Attendance Management System API

API for teacher authentication, class management, student roster management, and attendance tracking.

## Quick Start

### Using Docker

```bash
docker build -t attendance-api .
docker run -p 8000:8000 attendance-api
```

### Using Python

```bash
pip install -r requirements.txt
python app.py
```

## API Documentation

Once running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Default Credentials

- Email: `teacher@school.edu`
- Password: `password123`

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - Teacher login
- `POST /api/v1/auth/logout` - Teacher logout
- `POST /api/v1/auth/refresh` - Refresh access token

### Teacher Profile
- `GET /api/v1/teachers/me` - Get current teacher profile
- `PUT /api/v1/teachers/me` - Update current teacher profile

### Classes
- `GET /api/v1/classes` - List all classes
- `POST /api/v1/classes` - Create a new class
- `GET /api/v1/classes/{class_id}` - Get class details
- `PUT /api/v1/classes/{class_id}` - Update a class
- `DELETE /api/v1/classes/{class_id}` - Delete a class

### Students
- `GET /api/v1/classes/{class_id}/students` - List students in a class
- `POST /api/v1/classes/{class_id}/students` - Add a student to a class
- `POST /api/v1/classes/{class_id}/students/import` - Import students from CSV
- `GET /api/v1/classes/{class_id}/students/export` - Export students to CSV
- `GET /api/v1/students/{student_id}` - Get student details
- `PUT /api/v1/students/{student_id}` - Update a student
- `DELETE /api/v1/students/{student_id}` - Remove a student

### Attendance
- `GET /api/v1/classes/{class_id}/attendance` - List attendance records
- `POST /api/v1/classes/{class_id}/attendance` - Mark attendance
- `POST /api/v1/classes/{class_id}/attendance/bulk` - Bulk mark attendance
- `GET /api/v1/classes/{class_id}/attendance/export` - Export attendance to CSV
- `PUT /api/v1/attendance/{attendance_id}` - Update attendance record

### Reports & Dashboard
- `GET /api/v1/classes/{class_id}/reports/summary` - Get attendance summary
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/health` - Health check

## CSV Import Format

For student import, use a CSV file with the following columns:
- `first_name` (required)
- `last_name` (required)
- `student_number` (optional)
- `email` (optional)

Example:
```csv
first_name,last_name,student_number,email
John,Doe,STU001,john@school.edu
Jane,Smith,STU002,jane@school.edu