# School Management System API

A comprehensive K-12 school management system API built with FastAPI, featuring student enrollment, attendance tracking, staff management, and admissions processing.

## Features

- **Student Management**: Complete student lifecycle from enrollment to graduation
- **Class Management**: Organize students into classes with teacher assignments
- **Attendance Tracking**: Individual and bulk attendance recording with comprehensive reporting
- **Staff Management**: Multi-role staff system (admin, principal, admissions officer, teacher)
- **Admissions Portal**: Application processing with status workflow management
- **Real-time Data**: In-memory storage with instant updates and queries

## Quick Start

### Development Setup

```bash
# Install dependencies
pip install -r requirements.txt

# Run the development server
python app.py
```

The API will be available at `http://localhost:8000`

### Docker Deployment

```bash
# Build the image
docker build -t school-management-api .

# Run the container
docker run -p 8000:8000 school-management-api
```

## API Documentation

Once running, visit:
- **Interactive API Docs**: http://localhost:8000/docs
- **OpenAPI Schema**: http://localhost:8000/openapi.json
- **Health Check**: http://localhost:8000/api/v1/health

## Core Endpoints

### Students
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Create new student
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student information
- `DELETE /api/v1/students/{id}` - Soft delete student

### Classes
- `GET /api/v1/classes` - List all classes
- `POST /api/v1/classes` - Create new class
- `GET /api/v1/classes/{id}` - Get class details with enrollment

### Attendance
- `GET /api/v1/attendance` - Query attendance records with flexible filtering
- `POST /api/v1/attendance` - Mark individual attendance
- `POST /api/v1/attendance/bulk` - Mark attendance for entire class

### Staff
- `GET /api/v1/staff` - List staff members with role filtering
- `POST /api/v1/staff` - Add new staff member
- `GET /api/v1/staff/{id}` - Get staff details with assigned classes
- `PUT /api/v1/staff/{id}` - Update staff information

### Applications
- `GET /api/v1/applications` - List admission applications
- `POST /api/v1/applications` - Submit new application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update application status

## Key Features

### Smart Filtering
- **Students**: Search by name or student ID, filter by class or status
- **Staff**: Search by name or employee ID, filter by role or active status
- **Applications**: Search by applicant name, filter by status or grade
- **Attendance**: Filter by class, student, date, or date ranges

### Data Relationships
- Students are assigned to classes with teacher validation
- Attendance records link students and classes with duplicate prevention
- Staff roles determine permissions (only teachers can be class teachers)
- Applications follow a structured workflow (pending → under_review → interview_scheduled → approved/rejected)

### Business Logic
- **Auto-generated IDs**: Student IDs (STU-0001), Employee IDs (EMP-0001), Application Numbers (APP-0001)
- **Status Management**: Student status transitions (active ↔ inactive, active → graduated)
- **Capacity Control**: Classes have enrollment limits with current count tracking
- **Date Validation**: Cannot mark attendance for future dates
- **Unique Constraints**: Staff emails must be unique, class names unique per academic year

### Sample Data
The system includes realistic seed data:
- 4 staff members across different roles (principal, teachers, admissions officer)
- 3 classes for grades 5-6 with teacher assignments
- 4 enrolled students with complete parent information
- Recent attendance records with mixed statuses
- 3 admission applications in different workflow stages

## Configuration

Environment variables (optional):
- `APP_BASE_PATH`: Base path for API deployment (default: "")

Example `.env` file:
```
APP_BASE_PATH="/school-api"
```

## Architecture

- **Framework**: FastAPI with Pydantic v2 for validation
- **Storage**: In-memory dictionaries for development/testing
- **Structure**: Clean separation of routes, services, and schemas
- **Validation**: Comprehensive input validation with detailed error responses
- **Documentation**: Auto-generated OpenAPI documentation

## Production Notes

This implementation uses in-memory storage suitable for development, testing, and small deployments. For production use, consider:
- Replace in-memory storage with persistent database (PostgreSQL, MySQL)
- Add authentication and authorization
- Implement audit logging
- Add data backup and recovery
- Configure environment-specific settings
- Set up monitoring and alerting

The codebase is structured to make these transitions straightforward while maintaining the same API interface.