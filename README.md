# Daily Class Attendance Tracking System API

API for managing student attendance in classes.

## Features

- **Class Management**: Create, update, delete, and list classes
- **Student Management**: Create, update, delete, and list students
- **Enrollment**: Enroll students in classes and manage class rosters
- **Attendance Tracking**: Record daily attendance, view attendance history

## Quick Start

### Using Docker

```bash
docker build -t attendance-api .
docker run -p 8000:8000 attendance-api
```

### Using Python directly

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

## API Documentation

Once the server is running, access the interactive API documentation at:

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Classes
- `GET /api/v1/classes` - List all classes (with filtering, sorting, pagination)
- `POST /api/v1/classes` - Create a new class
- `GET /api/v1/classes/{class_id}` - Get class details
- `PUT /api/v1/classes/{class_id}` - Update a class
- `DELETE /api/v1/classes/{class_id}` - Delete a class (soft delete)

### Class Roster
- `GET /api/v1/classes/{class_id}/students` - Get students enrolled in a class
- `POST /api/v1/classes/{class_id}/students` - Enroll a student in a class
- `DELETE /api/v1/classes/{class_id}/students/{student_id}` - Remove student from class

### Students
- `GET /api/v1/students` - List all students (with filtering, sorting, pagination)
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{student_id}` - Get student details
- `PUT /api/v1/students/{student_id}` - Update a student
- `DELETE /api/v1/students/{student_id}` - Delete a student (soft delete)
- `GET /api/v1/students/{student_id}/attendance` - Get student attendance history

### Attendance
- `GET /api/v1/attendance/class/{class_id}` - Get class attendance for a date
- `POST /api/v1/attendance/class/{class_id}` - Submit class attendance
- `GET /api/v1/attendance/class/{class_id}/history` - Get class attendance history
- `PUT /api/v1/attendance/{attendance_id}` - Update attendance record

## Data Storage

This application uses in-memory storage. All data is reset when the server restarts.
Sample data is automatically seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)