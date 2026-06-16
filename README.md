# Student Records & Attendance Management System

API for managing student records, automated attendance tracking, and real-time reporting dashboards.

## Quick Start

### Local Development

1. Create virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the application:
```bash
python app.py
```

The API will be available at http://localhost:8000

### Docker

1. Build the image:
```bash
docker build -t student-attendance-system .
```

2. Run the container:
```bash
docker run -p 8000:8000 student-attendance-system
```

## API Documentation

Once running, access:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Key Endpoints

### Students
- `GET /api/v1/students` - List students with filtering/pagination
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update a student
- `DELETE /api/v1/students/{id}` - Soft delete (set inactive)
- `GET /api/v1/students/{id}/attendance-summary` - Get attendance stats

### Classes
- `GET /api/v1/classes` - List classes
- `POST /api/v1/classes` - Create a class
- `GET /api/v1/classes/{id}` - Get class details
- `PUT /api/v1/classes/{id}` - Update a class
- `DELETE /api/v1/classes/{id}` - Delete a class

### Enrollments
- `GET /api/v1/classes/{id}/enrollments` - List enrollments
- `POST /api/v1/classes/{id}/enrollments` - Enroll a student
- `DELETE /api/v1/classes/{id}/enrollments/{enrollment_id}` - Remove enrollment

### Attendance
- `GET /api/v1/attendance-records` - List attendance records
- `POST /api/v1/attendance-records` - Create single record
- `POST /api/v1/attendance-records/batch` - Batch create records
- `GET /api/v1/attendance-records/{id}` - Get record details
- `PUT /api/v1/attendance-records/{id}` - Update a record
- `DELETE /api/v1/attendance-records/{id}` - Delete a record

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/chronic-absences` - Get chronic absence list
- `GET /api/v1/dashboard/attendance-trend` - Get attendance trend data

### Reports
- `GET /api/v1/reports` - List reports
- `POST /api/v1/reports` - Generate a new report
- `GET /api/v1/reports/{id}` - Get report details
- `DELETE /api/v1/reports/{id}` - Delete a report
- `GET /api/v1/reports/{id}/download?format=csv|pdf|excel` - Download report

## Health Check

`GET /api/v1/health` - Returns service health status

## Data Storage

This application uses in-memory storage. Data persists only while the application is running and is seeded with sample data on startup.