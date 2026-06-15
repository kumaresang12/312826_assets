# Student Record Management System API

FERPA-compliant student record management system with automated attendance tracking and real-time SIS integration.

## Features

- **User Management**: Multi-role support (faculty, administrator, student, system_admin)
- **Student Records**: Comprehensive student profile management with FERPA compliance
- **Course Management**: Full course lifecycle with enrollment tracking
- **Attendance Tracking**: Real-time attendance marking with offline sync support
- **SIS Integration**: Connect with Student Information Systems for data synchronization
- **Reporting**: Generate attendance reports with scheduling capabilities
- **Dashboard**: Real-time analytics and at-risk student identification
- **Notifications**: Alert system for attendance thresholds and chronic absenteeism
- **Audit Logging**: Complete audit trail for compliance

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

4. View API documentation at `http://localhost:8000/docs`

### Docker

1. Build the image:
```bash
docker build -t srms-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 srms-api
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/logout` - User logout
- `POST /api/v1/auth/refresh` - Refresh access token
- `POST /api/v1/auth/mfa/setup` - Setup MFA
- `POST /api/v1/auth/mfa/verify` - Verify MFA code

### Users
- `GET /api/v1/users` - List users
- `POST /api/v1/users` - Create user
- `GET /api/v1/users/{user_id}` - Get user details
- `PUT /api/v1/users/{user_id}` - Update user
- `DELETE /api/v1/users/{user_id}` - Deactivate user

### Students
- `GET /api/v1/students` - List students
- `POST /api/v1/students` - Create student
- `GET /api/v1/students/{student_id}` - Get student details
- `PUT /api/v1/students/{student_id}` - Update student
- `DELETE /api/v1/students/{student_id}` - Deactivate student
- `GET /api/v1/students/{student_id}/attendance` - Get attendance history

### Courses
- `GET /api/v1/courses` - List courses
- `POST /api/v1/courses` - Create course
- `GET /api/v1/courses/{course_id}` - Get course details
- `PUT /api/v1/courses/{course_id}` - Update course
- `DELETE /api/v1/courses/{course_id}` - Delete course
- `GET /api/v1/courses/{course_id}/roster` - Get course roster
- `GET /api/v1/courses/{course_id}/sessions` - List class sessions
- `POST /api/v1/courses/{course_id}/sessions` - Create class session

### Attendance
- `GET /api/v1/attendance` - List attendance records
- `POST /api/v1/attendance` - Mark attendance
- `GET /api/v1/attendance/{attendance_id}` - Get attendance record
- `PUT /api/v1/attendance/{attendance_id}` - Update attendance
- `POST /api/v1/attendance/{attendance_id}/undo` - Undo attendance marking
- `POST /api/v1/attendance/bulk` - Bulk mark attendance
- `POST /api/v1/attendance/submit` - Submit attendance for session

### Dashboard
- `GET /api/v1/dashboard/overview` - Dashboard overview statistics
- `GET /api/v1/dashboard/attendance-trends` - Attendance trend data
- `GET /api/v1/dashboard/at-risk-students` - At-risk students list
- `GET /api/v1/dashboard/course-summary` - Course attendance summary

### Reports
- `GET /api/v1/reports` - List reports
- `POST /api/v1/reports` - Generate report
- `GET /api/v1/reports/{report_id}` - Get report details
- `DELETE /api/v1/reports/{report_id}` - Delete report
- `GET /api/v1/reports/{report_id}/download` - Download report

## Default Credentials

- **Admin**: admin@school.edu / admin123
- **Faculty**: jsmith@school.edu / faculty123

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |

## Data Storage

This application uses an in-memory data store for demonstration purposes. All data is lost when the application restarts.

## License

MIT