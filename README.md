# Student Attendance Report API

A FastAPI-based student attendance tracking and reporting system with in-memory storage.

## Features

- **Authentication**: User login with admin and teacher roles
- **Dashboard**: Real-time attendance statistics and recent activity
- **Class Management**: Create, read, update, and delete classes
- **Student Management**: Full CRUD operations with filtering and pagination
- **Attendance Tracking**: Mark attendance with bulk operations
- **Reporting**: Generate attendance reports with export capabilities
- **User Management**: Admin and teacher user management
- **Settings**: System configuration management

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

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, visit:
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

## Default Test Data

The application seeds with sample data:
- **Admin User**: `admin@school.com` / `admin123`
- **Teachers**: `sarah@school.com`, `michael@school.com` / `teacher123`
- **Classes**: Mathematics A, Science B, English A
- **Students**: 5 sample students across classes
- **Attendance**: Last 5 days of sample attendance data

## Key Endpoints

### Authentication
- `POST /api/v1/auth/login` - User authentication

### Dashboard
- `GET /api/v1/dashboard/stats` - Dashboard statistics
- `GET /api/v1/dashboard/recent-attendance` - Recent attendance records

### Classes
- `GET /api/v1/classes` - List all classes
- `POST /api/v1/classes` - Create new class
- `GET /api/v1/classes/{id}` - Get class details
- `PUT /api/v1/classes/{id}` - Update class
- `DELETE /api/v1/classes/{id}` - Delete class

### Students
- `GET /api/v1/students` - List students (with filtering and pagination)
- `POST /api/v1/students` - Create new student
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student
- `DELETE /api/v1/students/{id}` - Delete student
- `GET /api/v1/students/{id}/attendance` - Student attendance history

### Attendance
- `GET /api/v1/attendance` - List attendance records
- `POST /api/v1/attendance` - Mark attendance (bulk)

### Reports
- `GET /api/v1/reports/attendance` - Generate attendance report
- `GET /api/v1/reports/attendance/export` - Export report (CSV/PDF)

### Users
- `GET /api/v1/users` - List all users
- `POST /api/v1/users` - Create new user
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Delete user

### Settings
- `GET /api/v1/settings` - Get system settings
- `PUT /api/v1/settings` - Update system settings

## Business Rules

- Roll numbers must be unique within each class
- Cannot mark attendance for future dates
- Cannot delete class with active students
- Cannot delete user with attendance records
- Students marked as 'late' count as present
- Attendance percentages calculated automatically

## Data Storage

This implementation uses in-memory storage for simplicity. All data is reset when the application restarts. In production, you would replace this with a proper database.

## Architecture

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **In-memory Storage**: Simple dict-based data persistence
- **Modular Design**: Separated routes, services, and schemas

## Environment Variables

- `APP_BASE_PATH`: Optional base path for deployment (default: empty)

For production deployment, consider:
- Database integration (PostgreSQL, MySQL)
- JWT authentication with proper token management
- File upload for student photos
- Email notifications
- Advanced reporting with charts
- Backup and data export features