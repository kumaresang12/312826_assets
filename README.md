# Student Attendance Management System API

RESTful API for student record management, attendance tracking, and real-time reporting.

## Features

- **Student Management**: Create, read, update, delete student records with automatic student number generation
- **Course Management**: Full CRUD operations for courses with enrollment tracking
- **Attendance Tracking**: Record attendance via biometric, QR code, or manual entry with duplicate prevention
- **Bulk Attendance**: Record attendance for multiple students at once
- **Leave Requests**: Submit, approve, and reject leave requests with workflow support
- **Dashboard & Analytics**: Real-time statistics, attendance trends, and reports
- **Reports**: Generate attendance reports with filtering options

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
docker build -t student-attendance-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 student-attendance-api
```

## API Documentation

Once running, access:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Students
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{student_id}` - Get student by ID
- `PUT /api/v1/students/{student_id}` - Update student
- `DELETE /api/v1/students/{student_id}` - Delete student

### Courses
- `GET /api/v1/courses` - List courses with filtering and pagination
- `POST /api/v1/courses` - Create a new course
- `GET /api/v1/courses/{course_id}` - Get course by ID
- `PUT /api/v1/courses/{course_id}` - Update course
- `DELETE /api/v1/courses/{course_id}` - Delete course

### Attendance
- `GET /api/v1/attendance` - List attendance records with filtering
- `POST /api/v1/attendance` - Record attendance
- `POST /api/v1/attendance/bulk` - Record bulk attendance
- `GET /api/v1/attendance/{attendance_id}` - Get attendance record
- `PUT /api/v1/attendance/{attendance_id}` - Update attendance record
- `DELETE /api/v1/attendance/{attendance_id}` - Delete attendance record

### Leave Requests
- `GET /api/v1/leave-requests` - List leave requests
- `POST /api/v1/leave-requests` - Create leave request
- `GET /api/v1/leave-requests/{leave_request_id}` - Get leave request
- `PUT /api/v1/leave-requests/{leave_request_id}` - Update leave request
- `DELETE /api/v1/leave-requests/{leave_request_id}` - Delete leave request
- `POST /api/v1/leave-requests/{leave_request_id}/approve` - Approve leave request
- `POST /api/v1/leave-requests/{leave_request_id}/reject` - Reject leave request

### Dashboard & Reports
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/attendance-trend` - Get attendance trend data
- `GET /api/v1/reports/attendance` - Generate attendance report

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | `` (empty) |

## Data Storage

This application uses an in-memory data store. Data persists only for the lifetime of the process. Sample data is automatically seeded on startup.

## Project Structure

```
├── src/
│   ├── __init__.py
│   ├── main.py           # FastAPI application entry point
│   ├── database.py       # In-memory store
│   ├── models.py         # Entity collection keys
│   ├── schemas.py        # Pydantic request/response models
│   ├── routes/
│   │   ├── __init__.py
│   │   └── api.py        # API route handlers
│   └── services/
│       ├── __init__.py
│       └── core.py       # Business logic and CRUD operations
├── app.py                # Uvicorn entry point
├── requirements.txt      # Python dependencies
├── Dockerfile           # Production Docker image
└── README.md            # This file