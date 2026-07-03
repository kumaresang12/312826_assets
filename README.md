# Student Attendance Management API

A FastAPI-based REST API for managing student attendance, classes, and faculty notifications with in-memory storage.

## Features

- **Student Management**: Create, read, update, and delete student records
- **Instructor Management**: Manage instructor profiles and assignments
- **Class Management**: Handle class schedules, rooms, and capacity
- **Attendance Tracking**: Record and monitor student attendance with various methods
- **Advanced Filtering**: Search and filter by multiple criteria
- **Pagination**: Efficient data retrieval with page-based navigation

## Quick Start

### Prerequisites

- Python 3.11 or higher
- pip package manager

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd student-attendance-api
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Docker Deployment

```bash
# Build the image
docker build -t student-attendance-api .

# Run the container
docker run -p 8000:8000 student-attendance-api
```

## API Documentation

Once running, visit:
- **Interactive API Docs**: `http://localhost:8000/docs`
- **ReDoc Documentation**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Endpoints

### Students
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{id}` - Get student by ID
- `PUT /api/v1/students/{id}` - Update student
- `DELETE /api/v1/students/{id}` - Delete student

### Instructors
- `GET /api/v1/instructors` - List instructors with filtering and pagination
- `POST /api/v1/instructors` - Create a new instructor
- `GET /api/v1/instructors/{id}` - Get instructor by ID
- `PUT /api/v1/instructors/{id}` - Update instructor
- `DELETE /api/v1/instructors/{id}` - Delete instructor

### Classes
- `GET /api/v1/classes` - List classes with filtering and pagination
- `POST /api/v1/classes` - Create a new class
- `GET /api/v1/classes/{id}` - Get class by ID
- `PUT /api/v1/classes/{id}` - Update class
- `DELETE /api/v1/classes/{id}` - Delete class

### Attendance
- `GET /api/v1/attendance` - List attendance records with filtering
- `POST /api/v1/attendance` - Record student attendance
- `GET /api/v1/attendance/{id}` - Get attendance record by ID
- `PUT /api/v1/attendance/{id}` - Update attendance record

## Data Models

### Student
- **student_id**: Unique identifier (max 20 chars)
- **first_name, last_name**: Student name (max 100 chars each)
- **email**: Contact email (max 255 chars, unique)
- **department**: Academic department (max 100 chars)
- **phone**: Optional phone number (max 20 chars)
- **status**: active, inactive, or graduated

### Instructor
- **employee_id**: Unique identifier (max 20 chars)
- **first_name, last_name**: Instructor name (max 100 chars each)
- **email**: Contact email (max 255 chars, unique)
- **department**: Teaching department (max 100 chars)
- **phone**: Optional phone number (max 20 chars)
- **status**: active or inactive

### Class
- **class_code**: Unique course code (max 20 chars)
- **class_name**: Course name (max 200 chars)
- **instructor_id**: Reference to instructor
- **department**: Course department (max 100 chars)
- **start_time, end_time**: Class schedule times
- **room**: Classroom location (max 50 chars)
- **days_of_week**: Array of weekdays
- **capacity**: Maximum enrollment (optional)
- **status**: active, completed, or cancelled

### Attendance Record
- **student_id**: Reference to student
- **class_id**: Reference to class
- **class_date**: Date of class session
- **status**: present, absent, late, or excused
- **recording_method**: manual, self_checkin, biometric, or qr_code
- **check_in_time**: Optional arrival time
- **absence_reason**: Optional reason for absence (max 500 chars)
- **instructor_notes**: Optional notes (max 1000 chars)

## Filtering and Search

### Students & Instructors
- **search**: Search by name or ID
- **department**: Filter by department
- **status**: Filter by status

### Classes
- **search**: Search by class name or code
- **instructor_id**: Filter by instructor
- **department**: Filter by department
- **status**: Filter by status

### Attendance
- **student_id**: Filter by student
- **class_id**: Filter by class
- **date_from, date_to**: Date range filtering
- **status**: Filter by attendance status
- **recording_method**: Filter by recording method

## Business Rules

1. **Unique Constraints**: Student IDs, instructor employee IDs, class codes, and emails must be unique
2. **Attendance Duplicates**: Only one attendance record per student/class/date combination
3. **Cascade Deletion**: Deleting students or classes removes related attendance records
4. **Instructor Protection**: Active instructors cannot be deleted if they have active classes
5. **Status Validation**: "Late" attendance requires check-in time; "excused" should have absence reason

## Sample Data

The application automatically seeds with sample data including:
- 3 instructors across different departments
- 4 students with various statuses
- 3 classes with different schedules
- 4 attendance records with different statuses and methods

## Environment Variables

Create a `.env` file based on `.env.example`:

```bash
# Application Configuration
APP_BASE_PATH=

# Server Configuration  
HOST=0.0.0.0
PORT=8000

# CORS Configuration
CORS_ORIGINS=*
```

## Development

### Project Structure

```
src/
├── __init__.py
├── main.py              # FastAPI application setup
├── database.py          # In-memory storage management
├── models.py            # Data model definitions
├── schemas.py           # Pydantic request/response models
├── routes/
│   ├── __init__.py
│   └── api.py           # API route handlers
└── services/
    ├── __init__.py
    └── core.py           # Business logic and CRUD operations
```

### Running Tests

The API includes comprehensive validation and error handling. Test the endpoints using the interactive documentation at `/docs` or with tools like curl or Postman.

### Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.