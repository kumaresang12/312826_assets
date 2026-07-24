# School Attendance Management API

A comprehensive RESTful API for managing student attendance with support for parent portals and teacher dashboards.

## Features

- **Student Management**: Create, read, update, and delete student records
- **Attendance Tracking**: Mark daily attendance with multiple status options (present, absent, late, excused)
- **Bulk Attendance**: Mark attendance for entire classes at once
- **Absence Requests**: Parents can submit absence requests for approval
- **Class Management**: Organize students into classes with assigned teachers
- **Attendance Reports**: Generate attendance summaries and statistics
- **Role-based Access**: Support for parents, teachers, and administrators

## Quick Start

### Using Docker

1. Build and run the container:
```bash
docker build -t school-attendance-api .
docker run -p 8000:8000 school-attendance-api
```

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

## API Documentation

Once running, access the interactive API documentation at:
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

## Authentication

The API includes a simple authentication system. Use these test credentials:

**Admin User:**
- Email: `admin@school.edu`
- Password: `admin123`

**Teacher Users:**
- Email: `sarah.johnson@school.edu`
- Password: `teacher123`

**Parent Users:**
- Email: `john.smith@email.com`
- Password: `parent123`

## Key Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login

### Students
- `GET /api/v1/students` - List students (with filtering and pagination)
- `POST /api/v1/students` - Create new student
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student
- `DELETE /api/v1/students/{id}` - Delete student

### Attendance
- `GET /api/v1/attendance` - Get attendance records (with filtering)
- `POST /api/v1/attendance` - Mark individual attendance
- `POST /api/v1/attendance/bulk` - Bulk mark attendance for a class
- `PUT /api/v1/attendance/{id}` - Update attendance record

### Absence Requests
- `GET /api/v1/absence-requests` - List absence requests
- `POST /api/v1/absence-requests` - Submit absence request
- `PUT /api/v1/absence-requests/{id}` - Update request status (admin only)

### Classes
- `GET /api/v1/classes` - List classes

### Reports
- `GET /api/v1/reports/attendance-summary` - Get attendance statistics

## Sample Data

The API comes with sample data including:
- 5 students across 4 different classes
- 3 teachers and 4 parent users
- 30 days of attendance history
- Sample absence requests

## Data Model

### User Roles
- **Parent**: Can view their children's attendance and submit absence requests
- **Teacher**: Can mark attendance and view class rosters
- **Admin**: Full access to manage students, approve requests, and generate reports

### Attendance Status Options
- `present` - Student was present
- `absent` - Student was absent (unexcused)
- `late` - Student arrived late
- `excused` - Student was absent but excused

### Absence Request Workflow
1. Parent submits absence request
2. Request starts in "pending" status
3. Admin approves or rejects the request
4. Approved absences are automatically marked as "excused"

## Architecture

- **Framework**: FastAPI with Pydantic validation
- **Storage**: In-memory dictionary store (no external database required)
- **Authentication**: Simple token-based system (JWT recommended for production)
- **CORS**: Configured for cross-origin requests

## Production Considerations

For production deployment, consider:

1. **Database**: Replace in-memory store with PostgreSQL or MongoDB
2. **Authentication**: Implement JWT tokens with proper expiration
3. **Authorization**: Add role-based access control middleware
4. **Logging**: Add structured logging for audit trails
5. **Validation**: Add input sanitization and rate limiting
6. **Monitoring**: Add health checks and metrics collection

## Environment Variables

Create a `.env` file based on `.env.example`:

```bash
APP_BASE_PATH=          # Optional path prefix for deployment
CORS_ORIGINS=*          # Comma-separated list of allowed origins
```

## Health Check

The API includes a health check endpoint:
```bash
curl http://localhost:8000/api/v1/health
```

Returns: `{"status": "healthy"}`