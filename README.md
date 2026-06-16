# Student Records Management System API

API for managing student profiles, enrollments, and attendance tracking.

## Features

- **Student Management**: Create, update, delete, and search student profiles
- **Guardian Management**: Manage student guardians with primary contact designation
- **Class Management**: Create and manage classes with capacity tracking
- **Enrollment Management**: Enroll students in classes with status tracking
- **Attendance Tracking**: Record and track daily attendance with bulk operations
- **Dashboard Statistics**: View real-time statistics and attendance summaries

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t student-records-api .

# Run the container
docker run -p 8000:8000 student-records-api
```

## API Documentation

Once running, access the interactive API documentation:

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Students
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{student_id}` - Get student details
- `PUT /api/v1/students/{student_id}` - Update student
- `DELETE /api/v1/students/{student_id}` - Delete student

### Guardians
- `GET /api/v1/students/{student_id}/guardians` - List student's guardians
- `POST /api/v1/students/{student_id}/guardians` - Add guardian to student
- `PUT /api/v1/guardians/{guardian_id}` - Update guardian
- `DELETE /api/v1/guardians/{guardian_id}` - Delete guardian

### Classes
- `GET /api/v1/classes` - List classes with filtering
- `POST /api/v1/classes` - Create a new class
- `GET /api/v1/classes/{class_id}` - Get class details
- `PUT /api/v1/classes/{class_id}` - Update class
- `DELETE /api/v1/classes/{class_id}` - Delete class
- `GET /api/v1/classes/{class_id}/roster` - Get class roster

### Enrollments
- `GET /api/v1/enrollments` - List enrollments with filtering
- `POST /api/v1/enrollments` - Create enrollment
- `GET /api/v1/enrollments/{enrollment_id}` - Get enrollment details
- `PUT /api/v1/enrollments/{enrollment_id}` - Update enrollment
- `DELETE /api/v1/enrollments/{enrollment_id}` - Delete enrollment

### Attendance
- `GET /api/v1/attendance` - List attendance records
- `POST /api/v1/attendance` - Create attendance record
- `POST /api/v1/attendance/bulk` - Bulk create attendance
- `PUT /api/v1/attendance/{attendance_id}` - Update attendance
- `DELETE /api/v1/attendance/{attendance_id}` - Delete attendance

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/attendance-summary` - Get attendance summary by class
- `GET /api/v1/dashboard/recent-activity` - Get recent system activity

## Data Storage

This application uses in-memory storage. Data will be reset when the application restarts. Sample data is automatically seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (e.g., `/app`)