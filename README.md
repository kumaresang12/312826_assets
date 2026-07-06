# Attendance Management System API

A FastAPI-based REST API for managing student attendance with QR code scanning capabilities and manual entry options.

## Features

- **User Management**: Create and manage students and teachers
- **Class Management**: Organize classes with teacher assignments
- **Session Management**: Schedule and track class sessions
- **QR Code Attendance**: Generate QR codes for quick attendance marking
- **Manual Attendance**: Mark attendance manually for students
- **Bulk Operations**: Mark attendance for multiple students at once
- **Appeals System**: Allow students to appeal attendance decisions
- **Reporting**: Generate attendance analytics and reports

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login

### Users
- `GET /api/v1/users` - List users with filtering
- `POST /api/v1/users` - Create new user
- `GET /api/v1/users/{id}` - Get user by ID
- `PUT /api/v1/users/{id}` - Update user

### Classes
- `GET /api/v1/classes` - List classes with pagination
- `POST /api/v1/classes` - Create new class
- `GET /api/v1/classes/{id}` - Get class details
- `PUT /api/v1/classes/{id}` - Update class
- `DELETE /api/v1/classes/{id}` - Delete class
- `GET /api/v1/classes/{id}/sessions` - Get sessions for class

### Sessions
- `POST /api/v1/sessions` - Create new session
- `GET /api/v1/sessions/{id}` - Get session details
- `PUT /api/v1/sessions/{id}` - Update session
- `POST /api/v1/sessions/{id}/qr-code` - Generate QR code
- `GET /api/v1/sessions/{id}/attendance` - Get attendance records

### Attendance
- `POST /api/v1/attendance` - Mark individual attendance
- `POST /api/v1/attendance/bulk` - Bulk mark attendance
- `POST /api/v1/attendance/qr-scan` - Mark attendance via QR scan

### Appeals
- `GET /api/v1/appeals` - List attendance appeals
- `POST /api/v1/appeals` - Create attendance appeal
- `PUT /api/v1/appeals/{id}` - Update appeal status

### Reports
- `GET /api/v1/reports/attendance` - Generate attendance reports

## Quick Start

### Using Docker

1. **Build and run the container:**
   ```bash
   docker build -t attendance-api .
   docker run -p 8000:8000 attendance-api
   ```

2. **Access the API:**
   - API: http://localhost:8000
   - Interactive docs: http://localhost:8000/docs
   - Health check: http://localhost:8000/api/v1/health

### Local Development

1. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application:**
   ```bash
   python app.py
   ```

3. **Access the API:**
   - API: http://localhost:8000
   - Interactive docs: http://localhost:8000/docs

## Sample Data

The application includes sample data for testing:

### Teachers
- John Smith (john.smith@school.edu) - CS101 teacher
- Sarah Wilson (sarah.wilson@school.edu) - MATH301 teacher

### Students
- Alice Johnson (STU001) - Enrolled in CS101
- Bob Brown (STU002) - Enrolled in both classes
- Charlie Davis (STU003) - Enrolled in both classes
- Diana Miller (STU004) - Enrolled in MATH301

### Classes
- **CS101**: Introduction to Computer Science
- **MATH301**: Advanced Mathematics

### Default Login Credentials
- **Teachers**: password = "teacher123"
- **Students**: password = "student123"

## API Usage Examples

### Create a User
```bash
curl -X POST "http://localhost:8000/api/v1/users" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "new.student@example.com",
    "password": "password123",
    "first_name": "New",
    "last_name": "Student",
    "role": "student",
    "student_id": "STU005"
  }'
```

### Generate QR Code for Session
```bash
curl -X POST "http://localhost:8000/api/v1/sessions/{session_id}/qr-code"
```

### Mark Attendance via QR Code
```bash
curl -X POST "http://localhost:8000/api/v1/attendance/qr-scan" \
  -H "Content-Type: application/json" \
  -d '{
    "token": "qr-token-here",
    "student_id": "student-id-here"
  }'
```

### Get Attendance Report
```bash
curl "http://localhost:8000/api/v1/reports/attendance?class_id={class_id}&format=json"
```

## Data Storage

This application uses **in-memory storage** for development and testing purposes. All data is stored in Python dictionaries and will be lost when the application restarts. For production use, consider integrating with a persistent database.

## Environment Configuration

Copy `.env.example` to `.env` and modify as needed:

```bash
cp .env.example .env
```

Key configuration options:
- `APP_BASE_PATH`: Base path for the application (default: "")
- `HOST`: Server host (default: "0.0.0.0")
- `PORT`: Server port (default: 8000)

## Response Format

All API responses follow a consistent format:

**Success Response:**
```json
{
  "id": "uuid",
  "field1": "value1",
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-01-01T00:00:00Z"
}
```

**Error Response:**
```json
{
  "status_code": 422,
  "error_type": "validation_error",
  "message": "Invalid input",
  "details": {...}
}
```

**List Response:**
```json
{
  "items": [...],
  "total": 100,
  "page": 1,
  "page_size": 20
}
```

## Health Check

Monitor application health:

```bash
curl http://localhost:8000/api/v1/health
```

Response:
```json
{"status": "healthy"}