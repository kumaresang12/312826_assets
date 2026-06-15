# Student Record Management System API

FERPA-compliant student record management system with automated attendance tracking and real-time SIS integration.

## Features

- User management with role-based access control
- Student record management
- Department and course management
- Enrollment tracking
- Attendance session and record management
- Bulk attendance operations
- SIS integration and sync jobs
- Audit logging
- Notifications
- Reports generation
- Dashboard statistics and analytics
- Alert rules configuration
- System settings management

## Requirements

- Python 3.11+
- pip

## Installation

1. Clone the repository
2. Create a virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

## Running the Application

### Development

```bash
python app.py
```

Or using uvicorn directly:

```bash
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

### Docker

Build and run with Docker:

```bash
docker build -t student-record-system .
docker run -p 8000:8000 student-record-system
```

## API Documentation

Once the application is running, access the interactive API documentation at:

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Users
- `GET /api/v1/users` - List users
- `POST /api/v1/users` - Create user
- `GET /api/v1/users/{user_id}` - Get user
- `PUT /api/v1/users/{user_id}` - Update user
- `DELETE /api/v1/users/{user_id}` - Delete user

### Students
- `GET /api/v1/students` - List students
- `POST /api/v1/students` - Create student
- `GET /api/v1/students/{student_id}` - Get student
- `PUT /api/v1/students/{student_id}` - Update student
- `DELETE /api/v1/students/{student_id}` - Delete student
- `GET /api/v1/students/{student_id}/attendance-summary` - Get attendance summary

### Departments
- `GET /api/v1/departments` - List departments
- `POST /api/v1/departments` - Create department
- `GET /api/v1/departments/{department_id}` - Get department
- `PUT /api/v1/departments/{department_id}` - Update department
- `DELETE /api/v1/departments/{department_id}` - Delete department
- `GET /api/v1/departments/{department_id}/analytics` - Get analytics

### Courses
- `GET /api/v1/courses` - List courses
- `POST /api/v1/courses` - Create course
- `GET /api/v1/courses/{course_id}` - Get course
- `PUT /api/v1/courses/{course_id}` - Update course
- `DELETE /api/v1/courses/{course_id}` - Delete course
- `GET /api/v1/courses/{course_id}/roster` - Get roster

### Enrollments
- `GET /api/v1/enrollments` - List enrollments
- `POST /api/v1/enrollments` - Create enrollment
- `GET /api/v1/enrollments/{enrollment_id}` - Get enrollment
- `PUT /api/v1/enrollments/{enrollment_id}` - Update enrollment
- `DELETE /api/v1/enrollments/{enrollment_id}` - Delete enrollment

### Attendance Sessions
- `GET /api/v1/attendance-sessions` - List sessions
- `POST /api/v1/attendance-sessions` - Create session
- `GET /api/v1/attendance-sessions/{session_id}` - Get session
- `PUT /api/v1/attendance-sessions/{session_id}` - Update session
- `POST /api/v1/attendance-sessions/{session_id}/submit` - Submit session

### Attendance Records
- `GET /api/v1/attendance-records` - List records
- `POST /api/v1/attendance-records` - Create record
- `GET /api/v1/attendance-records/{id}` - Get record
- `PUT /api/v1/attendance-records/{id}` - Update record
- `DELETE /api/v1/attendance-records/{id}` - Delete record
- `POST /api/v1/attendance-records/bulk` - Bulk create
- `PUT /api/v1/attendance-records/bulk-update` - Bulk update
- `POST /api/v1/attendance-records/{id}/undo` - Undo record

### SIS Integrations
- `GET /api/v1/sis-integrations` - List integrations
- `POST /api/v1/sis-integrations` - Create integration
- `GET /api/v1/sis-integrations/{id}` - Get integration
- `PUT /api/v1/sis-integrations/{id}` - Update integration
- `DELETE /api/v1/sis-integrations/{id}` - Delete integration
- `POST /api/v1/sis-integrations/{id}/sync` - Trigger sync

### SIS Sync Jobs
- `GET /api/v1/sis-sync-jobs` - List sync jobs
- `GET /api/v1/sis-sync-jobs/{job_id}` - Get sync job

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs
- `GET /api/v1/audit-logs/{id}` - Get audit log

### Notifications
- `GET /api/v1/notifications` - List notifications
- `POST /api/v1/notifications` - Create notification
- `GET /api/v1/notifications/{id}` - Get notification
- `DELETE /api/v1/notifications/{id}` - Delete notification
- `POST /api/v1/notifications/{id}/mark-read` - Mark as read
- `POST /api/v1/notifications/mark-all-read` - Mark all as read

### Reports
- `GET /api/v1/reports` - List reports
- `POST /api/v1/reports` - Create report
- `GET /api/v1/reports/{id}` - Get report
- `DELETE /api/v1/reports/{id}` - Delete report
- `GET /api/v1/reports/{id}/download` - Download report

### Dashboard
- `GET /api/v1/dashboard/stats` - Get statistics
- `GET /api/v1/dashboard/attendance-trends` - Get trends
- `GET /api/v1/dashboard/at-risk-students` - Get at-risk students

### Alert Rules
- `GET /api/v1/alert-rules` - List rules
- `POST /api/v1/alert-rules` - Create rule
- `GET /api/v1/alert-rules/{id}` - Get rule
- `PUT /api/v1/alert-rules/{id}` - Update rule
- `DELETE /api/v1/alert-rules/{id}` - Delete rule

### System Settings
- `GET /api/v1/system-settings` - Get settings
- `PUT /api/v1/system-settings` - Update settings

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (default: empty)

## License

MIT License