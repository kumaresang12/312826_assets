# Student Attendance Management System API

API for managing student records, attendance tracking, and reporting with 100% accuracy validation.

## Features

- **Student Management**: Create, read, update, and delete student records
- **Class Management**: Manage classes/sections with capacity tracking
- **Attendance Tracking**: Record individual or bulk attendance with validation
- **Reporting**: Dashboard statistics, attendance summaries, and student reports
- **Export**: CSV export for students and attendance data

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
4. API documentation at `http://localhost:8000/docs`

### Docker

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
- `GET /api/v1/health` - Service health status

### Students
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{id}` - Get student by ID
- `PUT /api/v1/students/{id}` - Update a student
- `DELETE /api/v1/students/{id}` - Soft delete a student
- `GET /api/v1/students/export` - Export students to CSV

### Classes
- `GET /api/v1/classes` - List classes with filtering
- `POST /api/v1/classes` - Create a new class
- `GET /api/v1/classes/{id}` - Get class by ID
- `PUT /api/v1/classes/{id}` - Update a class
- `DELETE /api/v1/classes/{id}` - Archive a class
- `GET /api/v1/classes/{id}/students` - List students in a class

### Attendance
- `GET /api/v1/attendance` - List attendance records
- `POST /api/v1/attendance` - Create attendance record
- `GET /api/v1/attendance/{id}` - Get attendance by ID
- `PUT /api/v1/attendance/{id}` - Update attendance (with optimistic locking)
- `DELETE /api/v1/attendance/{id}` - Delete attendance record
- `POST /api/v1/attendance/bulk` - Bulk create attendance (100% coverage required)
- `POST /api/v1/attendance/validate` - Validate attendance before submission

### Reports
- `GET /api/v1/reports/dashboard` - Dashboard statistics
- `GET /api/v1/reports/attendance-summary` - Attendance summary report
- `GET /api/v1/reports/attendance-summary/export` - Export summary to CSV
- `GET /api/v1/reports/student/{id}` - Individual student report

## Data Persistence

This API uses an in-memory store. Data persists for the lifetime of the process but is lost on restart. Sample data is seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)