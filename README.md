# Student Attendance Management API

A FastAPI-based REST API for managing student attendance with role-based access control.

## Features

- **User Management**: Admin, Teacher, and Viewer roles
- **Class Management**: Create and manage classes with assigned teachers
- **Student Management**: Enroll students in classes with attendance tracking
- **Attendance Recording**: Mark daily attendance with multiple status options
- **Bulk Upload**: Import attendance records via CSV/Excel files
- **Reports & Analytics**: Dashboard stats and attendance summaries
- **Role-based Access**: Different permissions for different user types

## Quick Start

### Using Docker

```bash
# Build the image
docker build -t student-attendance-api .

# Run the container
docker run -p 8000:8000 student-attendance-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Start the server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, visit:
- **OpenAPI Docs**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

## Sample Data

The application comes pre-seeded with sample data:

### Users
- **Admin**: admin@school.edu / admin123
- **Teacher 1**: john.smith@school.edu / teacher123  
- **Teacher 2**: mary.jones@school.edu / teacher123
- **Viewer**: viewer@school.edu / viewer123

### Classes
- Mathematics Grade 10 (Section A) - John Smith
- Science Grade 9 (Section B) - Mary Jones

### Students
- Alice Johnson (STU001) - Math Class
- Bob Wilson (STU002) - Math Class  
- Charlie Brown (STU003) - Science Class

## Key Endpoints

### Authentication
- `POST /api/v1/auth/login` - User authentication

### User Management
- `GET /api/v1/users` - List all users (with filtering)
- `POST /api/v1/users` - Create new user
- `GET /api/v1/users/{id}` - Get user details
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Soft delete user

### Class Management  
- `GET /api/v1/classes` - List classes
- `POST /api/v1/classes` - Create class
- `GET /api/v1/classes/{id}` - Get class details
- `PUT /api/v1/classes/{id}` - Update class
- `DELETE /api/v1/classes/{id}` - Delete class

### Student Management
- `GET /api/v1/students` - List students (filterable by class/section)
- `POST /api/v1/students` - Enroll new student
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student
- `DELETE /api/v1/students/{id}` - Soft delete student

### Attendance Recording
- `GET /api/v1/attendance` - List attendance records (with filters)
- `POST /api/v1/attendance` - Create attendance record
- `GET /api/v1/attendance/{id}` - Get attendance record
- `PUT /api/v1/attendance/{id}` - Update attendance record
- `DELETE /api/v1/attendance/{id}` - Delete attendance record
- `POST /api/v1/attendance/bulk` - Bulk upload attendance

### Reports & Analytics
- `GET /api/v1/reports/dashboard` - Dashboard statistics
- `GET /api/v1/reports/attendance-summary` - Attendance summary report

## Business Rules

- **Attendance Status**: Present, Absent, Leave, Sick Leave, Half-day
- **No Duplicates**: One attendance record per student per date per class
- **Future Dates**: Cannot record attendance for future dates  
- **Teacher Assignment**: Only users with Teacher role can be assigned to classes
- **Soft Delete**: Users and students are soft deleted to preserve history
- **Attendance Calculation**: Present + (Half-day × 0.5) / Total Records × 100

## Data Storage

This implementation uses in-memory storage for simplicity. All data is stored in Python dictionaries and will be lost when the application restarts. For production use, integrate with a proper database like PostgreSQL.

## Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
APP_BASE_PATH=""  # Base path for API routes
HOST=0.0.0.0      # Server host
PORT=8000         # Server port  
CORS_ORIGINS="*"  # Allowed CORS origins
```

## Architecture

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **In-memory Storage**: Dict-based data store (development only)
- **Role-based Access**: Admin/Teacher/Viewer permissions
- **RESTful Design**: Standard HTTP methods and status codes

## Development

The application follows a clean architecture pattern:

```
src/
├── main.py          # FastAPI application setup
├── schemas.py       # Pydantic models for validation
├── database.py      # In-memory data store
├── models.py        # Data model definitions  
├── routes/
│   └── api.py       # API route handlers
└── services/
    └── core.py      # Business logic and CRUD operations
```

For production deployment, replace the in-memory storage with a proper database and add authentication/authorization middleware.