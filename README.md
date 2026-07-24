# Attendance Management API

iOS attendance management system with multi-role support for teachers, students, and admins.

## Features

- **Multi-role User Management**: Support for teachers, students, and administrators
- **Class Management**: Create and manage classes with teacher assignments and capacity limits  
- **Student Enrollment**: Enroll students in classes with capacity validation
- **Attendance Tracking**: Mark and update attendance with multiple status options
- **Correction Requests**: Students can request attendance corrections with admin approval workflow
- **Reporting**: Generate attendance summary reports with class breakdowns

## API Endpoints

### Users
- `GET /api/v1/users` - List users with filtering and pagination
- `POST /api/v1/users` - Create new user
- `GET /api/v1/users/{id}` - Get user details
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Delete user (soft delete)

### Classes
- `GET /api/v1/classes` - List classes with filtering
- `POST /api/v1/classes` - Create new class
- `GET /api/v1/classes/{id}` - Get class details
- `PUT /api/v1/classes/{id}` - Update class

### Enrollments
- `GET /api/v1/enrollments` - List enrollments
- `POST /api/v1/enrollments` - Enroll student in class
- `DELETE /api/v1/enrollments/{id}` - Remove enrollment

### Attendance
- `GET /api/v1/attendance` - List attendance records
- `POST /api/v1/attendance` - Mark attendance
- `PUT /api/v1/attendance/{id}` - Update attendance record

### Correction Requests
- `GET /api/v1/correction-requests` - List correction requests
- `POST /api/v1/correction-requests` - Submit correction request
- `POST /api/v1/correction-requests/{id}/approve` - Approve request
- `POST /api/v1/correction-requests/{id}/reject` - Reject request

### Reports
- `GET /api/v1/reports/attendance-summary` - Get attendance summary report

## Quick Start

### Development

```bash
# Clone the repository
git clone <repository-url>
cd attendance-management-api

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run the development server
python app.py
```

The API will be available at `http://localhost:8000`

- Interactive API documentation: `http://localhost:8000/docs`
- Alternative docs: `http://localhost:8000/redoc`

### Docker

```bash
# Build the image
docker build -t attendance-api .

# Run the container
docker run -p 8000:8000 attendance-api
```

## Sample Data

The application automatically seeds sample data on startup:

- **Admin**: admin@school.edu
- **Teachers**: j.smith@school.edu, m.johnson@school.edu  
- **Students**: alice.anderson@student.edu, bob.brown@student.edu, etc.
- **Classes**: Introduction to Computer Science, Advanced Mathematics
- **Sample attendance records and correction requests**

## Business Rules

- Users cannot be hard deleted, only deactivated
- Teachers can only be assigned to classes they have the teacher role for
- Students can only be enrolled in active classes within capacity limits
- Attendance records prevent duplicates for same student-class-date
- Correction requests can only be submitted for existing attendance records
- Only admin users can approve/reject correction requests

## Configuration

Environment variables can be set in `.env` file:

- `APP_BASE_PATH`: Base path for the API (default: "")
- `DEBUG`: Enable debug mode (default: false)
- `LOG_LEVEL`: Logging level (default: info)

## Technology Stack

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation using Python type hints
- **Uvicorn**: ASGI server implementation
- **In-memory Storage**: Simple dict-based storage for development

## API Documentation

The API follows OpenAPI 3.0.3 specification. When running the server, visit:
- `/docs` for Swagger UI documentation
- `/redoc` for ReDoc documentation
- `/openapi.json` for raw OpenAPI specification