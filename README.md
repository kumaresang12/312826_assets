# Student Attendance Application

Teacher-focused attendance application with student management and daily attendance tracking.

## Features

- Class management (CRUD operations)
- Student roster management
- Daily attendance tracking with draft support
- 7-day edit window for submitted attendance
- Audit logging for attendance changes
- Dashboard with statistics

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
docker build -t student-attendance-app .
```

2. Run the container:
```bash
docker run -p 8000:8000 student-attendance-app
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Health check endpoint

### Classes
- `GET /api/v1/classes` - List all classes
- `POST /api/v1/classes` - Create a new class
- `GET /api/v1/classes/{class_id}` - Get class details
- `PUT /api/v1/classes/{class_id}` - Update class
- `DELETE /api/v1/classes/{class_id}` - Delete class
- `GET /api/v1/classes/{class_id}/students` - Get students in a class

### Students
- `GET /api/v1/students` - List all students (paginated)
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{student_id}` - Get student details
- `PUT /api/v1/students/{student_id}` - Update student
- `DELETE /api/v1/students/{student_id}` - Delete student

### Attendance
- `GET /api/v1/attendance` - List attendance records (paginated)
- `POST /api/v1/attendance` - Submit final attendance
- `GET /api/v1/attendance/{class_id}/{date}` - Get attendance by class and date
- `GET /api/v1/attendance/{attendance_id}` - Get attendance by ID
- `PUT /api/v1/attendance/{attendance_id}` - Update attendance (within 7-day window)

### Drafts
- `GET /api/v1/attendance/{class_id}/draft?date=YYYY-MM-DD` - Get draft
- `POST /api/v1/attendance/{class_id}/draft` - Save draft

### Audit
- `GET /api/v1/audit/attendance/{attendance_id}` - Get audit logs

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Data Storage

This application uses an in-memory data store. Data will be reset when the application restarts. Sample data is automatically seeded on startup.