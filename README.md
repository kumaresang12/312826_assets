# Student Records Management System API

API for managing student profiles, enrollment, attendance tracking, and administrative functions.

## Features

- **Student Management**: Create, read, update, and delete student profiles
- **Guardian Management**: Track guardians and emergency contacts for students
- **Class Management**: Manage classes with capacity tracking and teacher assignments
- **Enrollment Management**: Enroll students in classes with status tracking
- **Attendance Tracking**: Record daily attendance with bulk entry support
- **Dashboard & Reports**: View statistics and generate enrollment/attendance reports

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Clone the repository and navigate to the project directory

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Using Docker

```bash
docker build -t student-records-api .
docker run -p 8000:8000 student-records-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Students
- `GET /api/v1/students` - List all students (with filtering and pagination)
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{student_id}` - Get student by ID
- `PUT /api/v1/students/{student_id}` - Update student
- `DELETE /api/v1/students/{student_id}` - Delete student

### Guardians
- `GET /api/v1/students/{student_id}/guardians` - List guardians for a student
- `POST /api/v1/students/{student_id}/guardians` - Add guardian to student
- `PUT /api/v1/guardians/{guardian_id}` - Update guardian
- `DELETE /api/v1/guardians/{guardian_id}` - Delete guardian

### Classes
- `GET /api/v1/classes` - List all classes
- `POST /api/v1/classes` - Create a new class
- `GET /api/v1/classes/{class_id}` - Get class by ID
- `PUT /api/v1/classes/{class_id}` - Update class
- `DELETE /api/v1/classes/{class_id}` - Delete class
- `GET /api/v1/classes/{class_id}/roster` - Get class roster

### Enrollments
- `GET /api/v1/enrollments` - List all enrollments
- `POST /api/v1/enrollments` - Create enrollment
- `GET /api/v1/enrollments/{enrollment_id}` - Get enrollment by ID
- `PUT /api/v1/enrollments/{enrollment_id}` - Update enrollment
- `DELETE /api/v1/enrollments/{enrollment_id}` - Delete enrollment

### Attendance
- `GET /api/v1/attendance` - List attendance records
- `POST /api/v1/attendance` - Record attendance
- `POST /api/v1/attendance/bulk` - Bulk attendance entry
- `PUT /api/v1/attendance/{attendance_id}` - Update attendance
- `DELETE /api/v1/attendance/{attendance_id}` - Delete attendance
- `GET /api/v1/attendance/summary` - Get attendance summary

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/today-attendance` - Get today's attendance overview

### Reports
- `GET /api/v1/reports/enrollment` - Generate enrollment report
- `GET /api/v1/reports/attendance` - Generate attendance report

## Data Storage

This application uses in-memory storage. All data is seeded with sample records on startup and will be reset when the application restarts.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | `` (empty) |

## License

MIT