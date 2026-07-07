# Aju Student Attendance System

A comprehensive student attendance management system built with FastAPI that provides authentication, student management, attendance tracking, reporting, and CSV export functionality.

## Features

- **Authentication**: Teacher/admin login with role-based access
- **Student Management**: Full CRUD operations for student records
- **Attendance Tracking**: Mark and manage daily attendance
- **Reporting**: Attendance summary reports with statistics
- **Data Export**: CSV export functionality for attendance data
- **Search & Filtering**: Advanced filtering by class, status, date ranges
- **Pagination**: Efficient handling of large datasets

## Quick Start

### Using Docker (Recommended)

```bash
# Clone and build
git clone <repository-url>
cd aju-student-attendance-system

# Build and run
docker build -t aju-attendance .
docker run -p 8000:8000 aju-attendance
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, visit:
- **Interactive API Docs**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/api/v1/health

## Authentication

### Default Credentials

The system comes with pre-seeded accounts:

| Username | Password | Role |
|----------|----------|------|
| admin | admin123 | admin |
| teacher1 | teacher123 | teacher |
| teacher2 | teacher456 | teacher |

### Login Process

```bash
curl -X POST "http://localhost:8000/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "admin123"}'
```

## Core Endpoints

### Students
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Create new student
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student
- `DELETE /api/v1/students/{id}` - Soft delete student

### Attendance
- `GET /api/v1/attendance` - Get attendance records with filters
- `POST /api/v1/attendance` - Mark attendance for multiple students
- `PUT /api/v1/attendance/{id}` - Update attendance record

### Reports
- `GET /api/v1/reports/attendance-summary` - Attendance statistics
- `GET /api/v1/reports/export` - Export attendance data as CSV

## Sample Data

The system includes sample data:
- **5 students** across different classes (10A, 10B, 11A)
- **Attendance records** for the last 5 days
- **Varied attendance patterns** including present, absent, and late statuses

## Student Management

### Create Student
```bash
curl -X POST "http://localhost:8000/api/v1/students" \
  -H "Content-Type: application/json" \
  -d '{
    "student_id": "STU006",
    "name": "John Doe", 
    "class_section": "10A",
    "email": "john@school.edu",
    "phone": "555-0106"
  }'
```

### Search Students
```bash
# Search by name
curl "http://localhost:8000/api/v1/students?search=alice"

# Filter by class
curl "http://localhost:8000/api/v1/students?class_section=10A"

# Filter active students only
curl "http://localhost:8000/api/v1/students?is_active=true"
```

## Attendance Management

### Mark Daily Attendance
```bash
curl -X POST "http://localhost:8000/api/v1/attendance" \
  -H "Content-Type: application/json" \
  -d '{
    "attendance_date": "2024-01-15",
    "records": [
      {"student_id": "uuid-here", "status": "present"},
      {"student_id": "uuid-here", "status": "absent", "notes": "Sick leave"}
    ]
  }'
```

### Get Attendance Records
```bash
# Get today's attendance
curl "http://localhost:8000/api/v1/attendance?date=2024-01-15"

# Get attendance for date range
curl "http://localhost:8000/api/v1/attendance?date_from=2024-01-10&date_to=2024-01-15"

# Filter by class and status
curl "http://localhost:8000/api/v1/attendance?class_section=10A&status=absent"
```

## Reporting

### Attendance Summary
```bash
curl "http://localhost:8000/api/v1/reports/attendance-summary?date_from=2024-01-01&date_to=2024-01-31&class_section=10A"
```

Returns statistics including:
- Total school days in period
- Present/absent/late day counts per student  
- Attendance rate percentage

### CSV Export
```bash
curl "http://localhost:8000/api/v1/reports/export?date_from=2024-01-01&date_to=2024-01-31" \
  -o attendance_report.csv
```

## Data Storage

This application uses **in-memory storage** for simplicity and development purposes. Data includes:

- **Users**: Authentication credentials and roles
- **Students**: Student profiles and class information
- **Attendance**: Daily attendance records with timestamps
- **Settings**: System configuration (reserved for future use)

> **Note**: All data is reset when the application restarts. For production use, integrate with a persistent database.

## Business Rules

- **Unique Constraints**: Student IDs must be unique across the system
- **Attendance Validation**: Cannot mark attendance for future dates
- **Duplicate Prevention**: One attendance record per student per date
- **Soft Deletion**: Students are deactivated (not deleted) to preserve attendance history
- **Attendance Rate**: Calculated as (present + late) / total_days × 100

## Error Handling

The API returns structured error responses:

```json
{
  "status_code": 422,
  "error_type": "validation_error", 
  "message": "Invalid input",
  "details": {"field": "error description"}
}
```

Common HTTP status codes:
- `200` - Success
- `201` - Created
- `204` - No Content (successful deletion)
- `401` - Unauthorized 
- `404` - Not Found
- `422` - Validation Error

## Development

### Project Structure
```
src/
├── __init__.py
├── main.py              # FastAPI app setup
├── database.py          # In-memory store management
├── models.py            # Data model definitions
├── schemas.py           # Pydantic request/response models
├── routes/
│   └── api.py          # API route handlers
└── services/
    └── core.py         # Business logic and CRUD operations
```

### Environment Variables

Copy `.env.example` to `.env` and customize:

```bash
cp .env.example .env
```

Available settings:
- `APP_BASE_PATH` - API base path prefix
- `DEBUG` - Enable debug mode
- `LOG_LEVEL` - Logging level
- `JWT_SECRET_KEY` - JWT signing key (future use)

## License

This project is licensed under the MIT License.