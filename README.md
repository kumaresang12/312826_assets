# School Attendance Management System API

API for managing student records, attendance tracking, and administrative workflows.

## Features

- User management (teachers, administrators, principals)
- Student records management
- Class management with student enrollments
- Attendance tracking (individual and bulk)
- Dashboard with summary statistics and attendance trends

## Setup

### Local Development

1. Create a virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

3. Run the application:
   ```bash
   python app.py
   ```

4. Access the API at `http://localhost:8000`
5. View API documentation at `http://localhost:8000/docs`

### Docker

1. Build the image:
   ```bash
   docker build -t school-attendance-api .
   ```

2. Run the container:
   ```bash
   docker run -p 8000:8000 school-attendance-api
   ```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Users
- `GET /api/v1/users` - List users with filtering and pagination
- `POST /api/v1/users` - Create a new user
- `GET /api/v1/users/{user_id}` - Get user by ID
- `PUT /api/v1/users/{user_id}` - Update user
- `DELETE /api/v1/users/{user_id}` - Delete user (soft delete)

### Students
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{student_id}` - Get student by ID
- `PUT /api/v1/students/{student_id}` - Update student
- `DELETE /api/v1/students/{student_id}` - Delete student (soft delete)

### Classes
- `GET /api/v1/classes` - List classes with filtering and pagination
- `POST /api/v1/classes` - Create a new class
- `GET /api/v1/classes/{class_id}` - Get class by ID
- `PUT /api/v1/classes/{class_id}` - Update class
- `DELETE /api/v1/classes/{class_id}` - Delete class
- `GET /api/v1/classes/{class_id}/students` - List students in a class

### Attendance
- `GET /api/v1/attendance` - List attendance records with filtering
- `POST /api/v1/attendance` - Create a single attendance record
- `POST /api/v1/attendance/bulk` - Create multiple attendance records
- `GET /api/v1/attendance/{attendance_id}` - Get attendance record by ID
- `PUT /api/v1/attendance/{attendance_id}` - Update attendance record
- `DELETE /api/v1/attendance/{attendance_id}` - Delete attendance record

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics
- `GET /api/v1/dashboard/attendance-trends` - Get attendance trends over time

## Data Model

### User Roles
- `teacher` - Can manage attendance for assigned classes
- `administrator` - Full access to all features
- `principal` - Full access to all features

### Student Status
- `active` - Currently enrolled
- `inactive` - No longer enrolled
- `transferred` - Transferred to another school
- `graduated` - Completed education

### Attendance Status
- `present` - Student was present
- `absent` - Student was absent
- `late` - Student arrived late
- `excused` - Absence was excused

### Reason Codes (for absences)
- `illness` - Student was sick
- `family_emergency` - Family emergency
- `appointment` - Medical or other appointment
- `transportation` - Transportation issues
- `other` - Other reasons

## Sample Data

The application comes pre-seeded with sample data including:
- 5 users (1 admin, 1 principal, 3 teachers)
- 5 students across grades 3-5
- 3 classes (Math, Science, English)
- Attendance records for today and yesterday