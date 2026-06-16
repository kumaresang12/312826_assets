# Student Records Management System API

API for managing student profiles, enrollments, and attendance tracking.

## Features

- Student profile management (CRUD operations)
- Guardian/parent contact management
- Class management with capacity tracking
- Student enrollment tracking
- Attendance recording (individual and bulk)
- Dashboard statistics
- Attendance reports with chronic absentee detection

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the server:
```bash
python app.py
```

3. Access the API at `http://localhost:8000`
4. View API documentation at `http://localhost:8000/docs`

### Docker

1. Build the image:
```bash
docker build -t student-records-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 student-records-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Students
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{id}` - Get student by ID
- `PUT /api/v1/students/{id}` - Update student
- `DELETE /api/v1/students/{id}` - Delete student

### Guardians
- `GET /api/v1/students/{id}/guardians` - List student's guardians
- `POST /api/v1/students/{id}/guardians` - Add guardian to student
- `PUT /api/v1/guardians/{id}` - Update guardian
- `DELETE /api/v1/guardians/{id}` - Delete guardian

### Classes
- `GET /api/v1/classes` - List classes
- `POST /api/v1/classes` - Create a new class
- `GET /api/v1/classes/{id}` - Get class by ID
- `PUT /api/v1/classes/{id}` - Update class
- `DELETE /api/v1/classes/{id}` - Delete class

### Enrollments
- `GET /api/v1/enrollments` - List enrollments
- `POST /api/v1/enrollments` - Create enrollment
- `GET /api/v1/enrollments/{id}` - Get enrollment by ID
- `PUT /api/v1/enrollments/{id}` - Update enrollment
- `DELETE /api/v1/enrollments/{id}` - Delete enrollment

### Attendance
- `GET /api/v1/attendance` - List attendance records
- `POST /api/v1/attendance` - Record attendance
- `POST /api/v1/attendance/bulk` - Bulk attendance recording
- `PUT /api/v1/attendance/{id}` - Update attendance
- `DELETE /api/v1/attendance/{id}` - Delete attendance

### Dashboard & Reports
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/attendance-summary` - Get attendance summary by class
- `GET /api/v1/reports/attendance` - Generate attendance report

## Sample Data

The application is pre-seeded with sample data including:
- 4 students across different grade levels
- 3 guardians linked to students
- 4 classes (3 homerooms + 1 elective)
- Multiple enrollments
- Attendance records for the past 5 weekdays

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (default: empty)