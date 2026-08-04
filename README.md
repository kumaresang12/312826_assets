# School Attendance Management API

A FastAPI-based REST API for managing student attendance, classes, and users in a school system.

## Features

- **User Management**: Create and manage teachers and administrators
- **Class Management**: Organize students into classes with assigned teachers
- **Student Management**: Track student information and enrollment
- **Attendance Tracking**: Mark and monitor daily attendance with status (present, absent, late)
- **Reporting**: Generate attendance summaries and statistics
- **Dashboard**: View real-time statistics and recent attendance data

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User authentication

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Classes
- `GET /api/v1/classes` - List classes with filtering and pagination
- `POST /api/v1/classes` - Create new class
- `GET /api/v1/classes/{id}` - Get class details
- `PUT /api/v1/classes/{id}` - Update class
- `DELETE /api/v1/classes/{id}` - Delete class

### Students
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Create new student
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student
- `DELETE /api/v1/students/{id}` - Delete student

### Attendance
- `GET /api/v1/attendance` - List attendance records with filtering
- `POST /api/v1/attendance` - Mark attendance for multiple students

### Reports
- `GET /api/v1/reports/attendance-summary` - Generate attendance summary (JSON/CSV)

### Users
- `GET /api/v1/users` - List users with filtering and pagination
- `POST /api/v1/users` - Create new user
- `GET /api/v1/users/{id}` - Get user details
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Delete user (soft delete)

## Quick Start

### Development

1. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application**:
   ```bash
   python app.py
   ```

3. **Access the API**:
   - API: http://localhost:8000/api/v1/
   - Interactive docs: http://localhost:8000/docs
   - Health check: http://localhost:8000/api/v1/health

### Docker

1. **Build and run**:
   ```bash
   docker build -t school-attendance-api .
   docker run -p 8000:8000 school-attendance-api
   ```

## Sample Data

The application includes sample data that is automatically loaded on startup:

- **Admin User**: admin@school.edu / admin123
- **Teachers**: sarah.johnson@school.edu / teacher123, mike.davis@school.edu / teacher123
- **Classes**: Mathematics 101 (Grade 9), English Literature (Grade 10), Physics Advanced (Grade 11)
- **Students**: 5 sample students distributed across classes
- **Attendance**: Sample attendance records for the past week

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (default: "")
- `PORT` - Server port (default: 8000)

## Data Model

### User
- Admin and teacher roles
- Email-based authentication
- Soft delete (status: active/inactive)

### Class
- Assigned to a teacher
- Contains multiple students
- Grade classification

### Student
- Unique student number and email
- Assigned to one class
- Active/inactive status
- Computed attendance rate

### Attendance
- Daily records per student
- Status: present, absent, late
- Optional notes
- Unique per student per date (upsert logic)

## Business Rules

- Teachers can only access their assigned classes
- Admin users have system-wide access
- Student numbers must be unique
- Attendance prevents duplicates (student + date)
- Deleting classes cascades to set student class_id to null
- Deleting students cascades to remove their attendance records
- Users with assigned classes cannot be deleted

## Technology Stack

- **FastAPI** - Modern Python web framework
- **Pydantic** - Data validation and serialization
- **Uvicorn** - ASGI server
- **In-memory storage** - No external database required