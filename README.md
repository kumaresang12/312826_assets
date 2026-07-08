# School Attendance Management API

A FastAPI-based school attendance management system with role-based access for administrators and teachers.

## Features

- **User Management**: Create and manage admin and teacher accounts
- **Class Management**: Organize classes with assigned teachers
- **Student Management**: Maintain student records and class assignments
- **Attendance Tracking**: Mark and track daily attendance with bulk operations
- **Reporting**: Generate daily and summary attendance reports in JSON or CSV format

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
- **Alternative Docs**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/api/v1/health

## Sample Data

The application comes with pre-seeded sample data:

- **Admin User**: admin@school.edu / password123
- **Teachers**: j.smith@school.edu, s.johnson@school.edu
- **Classes**: Mathematics 101 (Grade 9), English Literature (Grade 10)
- **Students**: Alice Brown, Bob Davis, Carol Wilson
- **Attendance**: Sample records for yesterday's date

## API Endpoints

### Users
- `GET /api/v1/users` - List users with filtering
- `POST /api/v1/users` - Create new user
- `GET /api/v1/users/{id}` - Get user details
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Delete user (soft delete)

### Classes
- `GET /api/v1/classes` - List classes with filtering
- `POST /api/v1/classes` - Create new class
- `GET /api/v1/classes/{id}` - Get class details
- `PUT /api/v1/classes/{id}` - Update class
- `DELETE /api/v1/classes/{id}` - Delete class

### Students
- `GET /api/v1/students` - List students with filtering
- `POST /api/v1/students` - Create new student
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student
- `DELETE /api/v1/students/{id}` - Delete student

### Attendance
- `GET /api/v1/attendance` - List attendance records with filtering
- `POST /api/v1/attendance` - Mark individual attendance
- `PUT /api/v1/attendance/{id}` - Update attendance record
- `DELETE /api/v1/attendance/{id}` - Delete attendance record
- `POST /api/v1/attendance/bulk` - Bulk mark attendance for multiple students

### Reports
- `GET /api/v1/reports/daily` - Generate daily attendance report
- `GET /api/v1/reports/summary` - Generate attendance summary report

## Business Rules

- Users can have ADMIN or TEACHER roles
- Only active teachers can be assigned to classes
- Students are auto-assigned sequential student numbers (STU-001, STU-002, etc.)
- Attendance can only be marked by ADMIN or TEACHER users
- Duplicate attendance records for the same student and date are prevented
- Class deletion cascades to remove associated attendance records
- User deletion is soft delete (status set to INACTIVE)

## Configuration

Environment variables can be set in `.env` file:

```
APP_BASE_PATH=""    # Base path for API deployment
DEBUG=true          # Enable debug mode
```

## Architecture

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: Dict-based storage for development/testing
- **Role-Based Access**: ADMIN and TEACHER user roles
- **RESTful API**: Following REST conventions
- **OpenAPI**: Automatic API documentation generation

## Development

The application uses in-memory storage suitable for development and testing. For production deployment, consider integrating with a persistent database.

All data is seeded automatically on startup and persists for the lifetime of the application process.