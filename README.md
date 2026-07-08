# Teacher-Centric Daily Attendance Tracking System

A streamlined attendance tracking application for small schools enabling teachers to efficiently mark daily student attendance.

## Features

- **Class Management**: Create and manage classes with grade levels and academic years
- **Student Management**: Track student enrollment and class assignments
- **Teacher Management**: Manage teachers and their class assignments
- **Daily Attendance**: Mark attendance individually or in bulk for entire classes
- **Dashboard**: View attendance statistics and pending classes at a glance
- **Reports**: Generate attendance summaries by class and date range

## Quick Start

### Using Docker

```bash
docker build -t attendance-system .
docker run -p 8000:8000 attendance-system
```

### Using Python

```bash
pip install -r requirements.txt
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Classes
- `GET /api/v1/classes` - List all classes with optional filtering
- `POST /api/v1/classes` - Create a new class
- `GET /api/v1/classes/{class_id}` - Get class details
- `PUT /api/v1/classes/{class_id}` - Update a class
- `DELETE /api/v1/classes/{class_id}` - Soft delete a class
- `GET /api/v1/classes/{class_id}/students` - Get students in a class
- `GET /api/v1/classes/{class_id}/teachers` - Get teachers for a class
- `POST /api/v1/classes/{class_id}/teachers` - Assign teacher to class
- `DELETE /api/v1/classes/{class_id}/teachers/{teacher_id}` - Remove teacher from class

### Students
- `GET /api/v1/students` - List all students with optional filtering
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{student_id}` - Get student details
- `PUT /api/v1/students/{student_id}` - Update a student
- `DELETE /api/v1/students/{student_id}` - Soft delete a student
- `POST /api/v1/students/{student_id}/classes` - Assign student to class
- `DELETE /api/v1/students/{student_id}/classes/{class_id}` - Remove student from class

### Teachers
- `GET /api/v1/teachers` - List all teachers with optional filtering
- `POST /api/v1/teachers` - Create a new teacher
- `GET /api/v1/teachers/{teacher_id}` - Get teacher details
- `PUT /api/v1/teachers/{teacher_id}` - Update a teacher
- `DELETE /api/v1/teachers/{teacher_id}` - Soft delete a teacher
- `GET /api/v1/teachers/{teacher_id}/classes` - Get classes for a teacher

### Attendance
- `GET /api/v1/attendance` - List attendance records (requires class_id)
- `POST /api/v1/attendance` - Create single attendance record
- `POST /api/v1/attendance/bulk` - Create bulk attendance records
- `GET /api/v1/attendance/{attendance_id}` - Get attendance record details
- `PUT /api/v1/attendance/{attendance_id}` - Update attendance record
- `GET /api/v1/attendance/summary` - Get attendance summary statistics

### Dashboard
- `GET /api/v1/dashboard/stats` - Get overall statistics
- `GET /api/v1/dashboard/today-attendance` - Get today's attendance status by class

## Sample Data

The application comes pre-seeded with sample data including:
- 3 teachers
- 3 classes
- 8 students
- Class assignments and enrollments
- Sample attendance records

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |