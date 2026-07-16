# School Attendance Management API

A FastAPI-based REST API for managing student attendance, classes, and users in a school system.

## Features

- **User Authentication**: Login/logout with role-based access (teacher/admin)
- **Student Management**: Create, read, update student records
- **Teacher Management**: Admin can manage teacher accounts
- **Class Management**: Create and manage classes with teacher assignments
- **Attendance Tracking**: Bulk attendance marking and individual record updates
- **Dashboard Views**: Role-specific dashboards for teachers and administrators
- **Export Functionality**: Export attendance data as CSV or PDF
- **Real-time Statistics**: Attendance rates and class summaries

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run the container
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

- **Interactive Docs**: `http://localhost:8000/docs`
- **OpenAPI Schema**: `http://localhost:8000/openapi.json`

## Default Users

The application comes with pre-seeded data:

**Admin User:**
- Email: `admin@school.edu`
- Password: `admin123456789`

**Teacher Users:**
- Email: `john.smith@school.edu` / Password: `teacher123456789`
- Email: `sarah.johnson@school.edu` / Password: `teacher123456789`
- Email: `mike.brown@school.edu` / Password: `teacher123456789`

## Key API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/logout` - User logout

### Students
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Create new student
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student

### Classes
- `GET /api/v1/classes` - List classes with filtering
- `POST /api/v1/classes` - Create new class
- `GET /api/v1/classes/{id}` - Get class details
- `PUT /api/v1/classes/{id}` - Update class
- `GET /api/v1/classes/{id}/students` - Get students in class

### Attendance
- `GET /api/v1/attendance` - List attendance records with filtering
- `POST /api/v1/attendance/mark` - Bulk mark attendance
- `PATCH /api/v1/attendance/{id}` - Update attendance record

### Dashboards
- `GET /api/v1/dashboard/teacher` - Teacher dashboard data
- `GET /api/v1/dashboard/admin` - Admin dashboard data

### Teachers (Admin Only)
- `GET /api/v1/admin/teachers` - List teachers
- `POST /api/v1/admin/teachers` - Create new teacher
- `GET /api/v1/admin/teachers/{id}` - Get teacher details
- `PUT /api/v1/admin/teachers/{id}` - Update teacher

### Exports
- `POST /api/v1/exports/attendance/csv` - Export attendance as CSV
- `POST /api/v1/exports/attendance/pdf` - Export attendance as PDF

## Business Rules

### Attendance Management
- Teachers can only mark attendance for their assigned classes
- Attendance can be marked for current date and up to 30 days in the past
- Records can be edited within 24 hours of initial marking
- Duplicate attendance prevention per student/class/date combination

### User Roles
- **Teachers**: Can view assigned classes, mark attendance, view student lists
- **Admins**: Full access to all features including teacher management

### Data Validation
- Student IDs must be unique across the system
- Class codes must be unique
- Email addresses must be unique for users
- Passwords must be at least 12 characters

## Architecture

- **Framework**: FastAPI with async support
- **Data Storage**: In-memory dictionary store (suitable for development/demo)
- **Authentication**: Session-based with secure token generation
- **Validation**: Pydantic v2 for request/response validation
- **Documentation**: Auto-generated OpenAPI/Swagger docs

## Development Notes

This implementation uses an in-memory data store for simplicity. For production use, you would typically integrate with:
- PostgreSQL or MySQL for persistent data storage
- Redis for session management
- Proper authentication middleware (JWT, OAuth2)
- Email service for notifications
- File storage service for document exports

## Health Check

The API includes a health check endpoint at `/api/v1/health` that returns the service status.

## Environment Variables

Create a `.env` file based on `.env.example`:

```bash
APP_BASE_PATH=          # Optional path prefix for the API
DEBUG=false             # Enable debug mode