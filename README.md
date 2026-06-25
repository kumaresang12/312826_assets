# Attendance Tracking System API

API for managing student attendance with check-in/check-out functionality.

## Features

- **Student Management**: Create, update, delete, and list students
- **Class Management**: Create, update, delete, and list classes
- **Enrollment**: Enroll and unenroll students in classes
- **Attendance Tracking**: Check-in, check-out, and mark absences
- **Dashboard**: View attendance summaries and statistics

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

The API will be available at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t attendance-tracking-system .
```

2. Run the container:
```bash
docker run -p 8000:8000 attendance-tracking-system
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Students
- `GET /api/v1/students` - List all students
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{student_id}` - Get student by ID
- `PUT /api/v1/students/{student_id}` - Update student
- `DELETE /api/v1/students/{student_id}` - Delete student
- `GET /api/v1/students/{student_id}/attendance-history` - Get attendance history

### Classes
- `GET /api/v1/classes` - List all classes
- `POST /api/v1/classes` - Create a new class
- `GET /api/v1/classes/{class_id}` - Get class by ID
- `PUT /api/v1/classes/{class_id}` - Update class
- `DELETE /api/v1/classes/{class_id}` - Delete class
- `GET /api/v1/classes/{class_id}/roster` - Get class roster with attendance
- `POST /api/v1/classes/{class_id}/enrollments` - Enroll student
- `DELETE /api/v1/classes/{class_id}/enrollments/{student_id}` - Unenroll student

### Attendance
- `POST /api/v1/attendance/check-in` - Record student check-in
- `POST /api/v1/attendance/check-out` - Record student check-out
- `POST /api/v1/attendance/mark-absent` - Mark student as absent
- `GET /api/v1/attendance/records` - List attendance records
- `GET /api/v1/attendance/records/{record_id}` - Get attendance record
- `PUT /api/v1/attendance/records/{record_id}` - Update attendance record

### Dashboard
- `GET /api/v1/dashboard/summary` - Get attendance summary

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)