# Student Attendance Management System API

API for managing student records, class sections, and daily attendance tracking.

## Features

- **Student Management**: CRUD operations for student records with filtering and pagination
- **Teacher Management**: CRUD operations for teacher records
- **Class Section Management**: Manage class sections with teacher assignments
- **Attendance Tracking**: Daily attendance recording with bulk submission support
- **Dashboard**: Real-time statistics and recent attendance summaries

## Quick Start

### Local Development

1. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

2. Run the application:
   ```bash
   python app.py
   ```

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
   ```bash
   docker build -t student-attendance-api .
   ```

2. Run the container:
   ```bash
   docker run -p 8000:8000 student-attendance-api
   ```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Students
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{id}` - Get student by ID
- `PUT /api/v1/students/{id}` - Update student
- `DELETE /api/v1/students/{id}` - Soft delete student

### Teachers
- `GET /api/v1/teachers` - List teachers
- `POST /api/v1/teachers` - Create a new teacher
- `GET /api/v1/teachers/{id}` - Get teacher by ID
- `PUT /api/v1/teachers/{id}` - Update teacher
- `DELETE /api/v1/teachers/{id}` - Delete teacher

### Class Sections
- `GET /api/v1/class-sections` - List class sections
- `POST /api/v1/class-sections` - Create a new class section
- `GET /api/v1/class-sections/{id}` - Get class section by ID
- `PUT /api/v1/class-sections/{id}` - Update class section
- `DELETE /api/v1/class-sections/{id}` - Delete class section
- `GET /api/v1/class-sections/{id}/students` - Get students in class section

### Attendance
- `GET /api/v1/attendance` - List attendance records
- `POST /api/v1/attendance` - Create single attendance record
- `POST /api/v1/attendance/bulk` - Submit bulk attendance for a class
- `GET /api/v1/attendance/summary` - Get attendance summary statistics
- `GET /api/v1/attendance/{id}` - Get attendance record by ID
- `PUT /api/v1/attendance/{id}` - Update attendance (within 24h correction window)

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-attendance` - Get recent attendance submissions

## Data Storage

This application uses an in-memory data store. Data is persisted only for the lifetime of the application process. Sample data is automatically seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)