# School Attendance Management API

A FastAPI-based system for managing student attendance tracking, class rosters, and generating attendance reports.

## Features

- **Student Management**: Create, update, and manage student profiles with enrollment numbers, contact information, and status tracking
- **Class Management**: Organize students into classes with teacher assignments and room allocations
- **Attendance Tracking**: Mark daily attendance with multiple status options (Present, Absent, Late, Excused, Sick)
- **Bulk Operations**: Mark attendance for multiple students simultaneously
- **Reporting**: Generate daily attendance reports and individual student attendance summaries
- **Authentication**: User authentication with role-based access (Admin, Teacher, Office Staff, Substitute)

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

- **API Documentation**: http://localhost:8000/docs
- **Health Check**: http://localhost:8000/api/v1/health

## API Overview

### Authentication
- `POST /api/v1/auth/login` - Login with email/password
- `GET /api/v1/auth/me` - Get current user profile

### Students
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Create new student
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student information
- `DELETE /api/v1/students/{id}` - Deactivate student

### Classes
- `GET /api/v1/classes` - List classes with filtering
- `POST /api/v1/classes` - Create new class
- `GET /api/v1/classes/{id}` - Get class details with roster
- `PUT /api/v1/classes/{id}` - Update class information
- `POST /api/v1/classes/{id}/students` - Add student to class roster

### Attendance
- `GET /api/v1/attendance` - List attendance records with filtering
- `POST /api/v1/attendance` - Mark single student attendance
- `POST /api/v1/attendance/bulk` - Mark attendance for multiple students
- `PUT /api/v1/attendance/{id}` - Update attendance record

### Reports
- `GET /api/v1/reports/daily` - Daily attendance summary by class/grade
- `GET /api/v1/reports/student/{student_id}` - Individual student attendance report

## Data Model

### Key Entities

**Students**: Core student information with enrollment numbers, personal details, and parent/guardian contacts

**Classes**: Academic classes with grade levels, academic years, teacher assignments, and room numbers

**Attendance**: Daily attendance records with status tracking and notes

**Users**: System users (teachers, administrators, office staff) with role-based permissions

### Attendance Status Options
- **PRESENT**: Student attended class
- **ABSENT**: Student did not attend without excuse
- **LATE**: Student arrived after start time
- **EXCUSED**: Authorized absence (appointment, family event)
- **SICK**: Student absent due to illness

## Sample Data

The system includes sample data for demonstration:
- 2 teachers and 1 administrator
- 5 students across grades 5-6
- 2 classes (Grade 5A Mathematics, Grade 6B Science)
- 7 days of sample attendance records

## Configuration

Environment variables can be set in `.env` file:

```env
APP_BASE_PATH=""  # Base path for deployment (e.g., "/school-api")
DEBUG=true
LOG_LEVEL=info
```

## Technology Stack

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **Uvicorn**: ASGI server
- **In-Memory Storage**: No external database required

## Development

The application uses an in-memory data store for simplicity and quick deployment. All data is reset when the application restarts. For production use, consider integrating with a persistent database.

### Project Structure

```
src/
├── main.py              # FastAPI application setup
├── schemas.py           # Pydantic data models
├── routes/
│   └── api.py          # API route handlers
├── services/
│   └── core.py         # Business logic layer
├── database.py         # In-memory data store
└── models.py           # Data model definitions
```

## License

This project is provided as-is for educational and demonstration purposes.