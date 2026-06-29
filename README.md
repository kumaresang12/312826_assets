# School Attendance Management API

A FastAPI-based school attendance management system for K-12 schools with teacher authentication, class roster management, and attendance tracking.

## Features

- **Teacher Authentication**: Login/logout with role-based access
- **Class Management**: View assigned classes and student rosters
- **Student Management**: Add, update, and remove students from rosters
- **Attendance Tracking**: Mark daily attendance with multiple status options
- **Bulk Operations**: Mark all present/absent, clear attendance, undo changes
- **Reports**: Daily attendance summaries and student attendance reports
- **Dashboard**: Overview of classes, attendance status, and pending tasks

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t school-attendance-api .
docker run -p 8000:8000 school-attendance-api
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

- **Interactive API Docs**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/api/v1/health

## Demo Data

The application comes with pre-seeded demo data including:

- **Teachers**: 
  - Username: `jsmith`, Password: `password123` (Teacher)
  - Username: `mjohnson`, Password: `password123` (Teacher)  
  - Username: `admin`, Password: `admin123` (Administrator)

- **Classes**: 4 sample classes across grades 9-11
- **Students**: 7 sample students enrolled in various classes
- **Attendance Records**: Sample attendance data for the last 3 days

## Key API Endpoints

### Authentication
- `POST /api/v1/auth/login` - Teacher login
- `POST /api/v1/auth/logout` - Teacher logout
- `GET /api/v1/auth/me` - Get current teacher profile

### Dashboard & Classes
- `GET /api/v1/dashboard` - Teacher dashboard with attendance summary
- `GET /api/v1/classes` - List assigned classes (paginated)
- `GET /api/v1/classes/{class_id}` - Get class details
- `GET /api/v1/classes/{class_id}/roster` - Get class roster with filtering

### Students
- `POST /api/v1/students` - Add new student
- `PUT /api/v1/students/{student_id}` - Update student information
- `DELETE /api/v1/students/{student_id}` - Remove student from roster

### Attendance
- `GET /api/v1/attendance/records` - List attendance records with filters
- `POST /api/v1/attendance/records` - Create attendance record for class/date
- `GET /api/v1/attendance/records/{record_id}` - Get specific attendance record
- `POST /api/v1/attendance/mark` - Mark attendance for students
- `POST /api/v1/attendance/bulk-actions` - Bulk attendance operations

### Reports
- `GET /api/v1/reports/daily-summary` - Daily attendance summary by date
- `GET /api/v1/reports/student-attendance` - Individual student attendance report

## Data Models

### Student Status Values
- `active` - Currently enrolled and attending
- `inactive` - Temporarily not attending
- `on_leave` - Officially on leave of absence  
- `transferred` - Moved to another school

### Attendance Status Values
- `present` - Student attended class
- `absent` - Student did not attend class
- `tardy` - Student arrived late
- `excused` - Absence is excused (illness, family emergency, etc.)
- `not_marked` - Attendance not yet recorded

### Bulk Attendance Actions
- `mark_all_present` - Mark all students as present
- `mark_all_absent` - Mark all students as absent
- `clear_all` - Reset all attendance to not marked
- `undo_last` - Undo the last set of changes

## Business Rules

- Attendance records cannot be created for future dates or dates older than 30 days
- Submitted attendance records cannot be modified
- Student numbers must be unique across the system
- Students are automatically enrolled in classes based on grade and section
- Attendance records are automatically submitted when all students are marked

## Architecture

- **FastAPI** - Modern Python web framework with automatic API documentation
- **Pydantic** - Data validation and serialization using Python type hints
- **In-Memory Storage** - Simple dict-based storage for demo purposes
- **UUID Primary Keys** - All entities use UUID strings for identification
- **ISO 8601 Timestamps** - Consistent datetime formatting across the API

## Environment Variables

- `APP_BASE_PATH` - Optional base path for deployment (e.g., "/school-api")
- `PORT` - Server port (default: 8000)

## Development Notes

This is a demo application using in-memory storage. For production use, you would need to:

- Replace in-memory storage with a proper database (PostgreSQL, MySQL)
- Implement proper JWT authentication with token expiration
- Add comprehensive input validation and error handling
- Implement audit logging for all data changes
- Add rate limiting and security middleware
- Set up proper logging and monitoring