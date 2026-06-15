# Student Record & Attendance Management System API

RESTful API for student records management, attendance tracking, and administrative dashboards.

## Features

- **Student Management**: Full CRUD operations for student records with support for bulk import, duplicate detection, and merge functionality
- **Emergency Contacts**: Manage up to 5 emergency contacts per student with priority ordering
- **Medical Information**: HIPAA-compliant storage of student medical information
- **Attendance Tracking**: Mark daily attendance, bulk operations, and attendance corrections with audit trail
- **Dashboard & Analytics**: Real-time attendance statistics, chronic absentee tracking, and attendance trends
- **Notifications**: Configurable notification templates with email/SMS support
- **Reports**: Generate and schedule attendance and student directory reports
- **Workflows**: Automated workflows for absence notifications and escalations
- **Task Management**: Create and track follow-up tasks for staff
- **Administration**: Manage grades, sections, users, and system settings

## Quick Start

### Using Python directly

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

### Using Docker

```bash
# Build the image
docker build -t student-attendance-api .

# Run the container
docker run -p 8000:8000 student-attendance-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Students
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{student_id}` - Get student details
- `PUT /api/v1/students/{student_id}` - Update student
- `DELETE /api/v1/students/{student_id}` - Delete student
- `POST /api/v1/students/bulk-import` - Bulk import students from CSV
- `GET /api/v1/students/duplicates` - List potential duplicates
- `POST /api/v1/students/duplicates/merge` - Merge duplicate records
- `GET /api/v1/students/export` - Export student directory

### Emergency Contacts
- `GET /api/v1/students/{student_id}/emergency-contacts` - List contacts
- `POST /api/v1/students/{student_id}/emergency-contacts` - Add contact
- `PUT /api/v1/students/{student_id}/emergency-contacts/{contact_id}` - Update contact
- `DELETE /api/v1/students/{student_id}/emergency-contacts/{contact_id}` - Delete contact

### Medical Information
- `GET /api/v1/students/{student_id}/medical-info` - Get medical info
- `PUT /api/v1/students/{student_id}/medical-info` - Update medical info

### Attendance
- `GET /api/v1/attendance` - List attendance records
- `POST /api/v1/attendance` - Mark attendance
- `POST /api/v1/attendance/bulk` - Bulk mark attendance
- `GET /api/v1/attendance/{attendance_id}` - Get attendance record
- `PUT /api/v1/attendance/{attendance_id}` - Correct attendance
- `GET /api/v1/attendance/by-class` - Get class attendance
- `GET /api/v1/attendance/export` - Export attendance report

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/attendance-trends` - Get attendance trends
- `GET /api/v1/dashboard/chronic-absentees` - Get chronic absentees list
- `GET /api/v1/dashboard/widgets` - List dashboard widgets
- `PUT /api/v1/dashboard/widgets` - Update widget configurations

### Notifications
- `GET /api/v1/notifications` - List notifications
- `POST /api/v1/notifications` - Send notification
- `GET /api/v1/notifications/{notification_id}` - Get notification
- `POST /api/v1/notifications/{notification_id}/resend` - Resend notification

### Notification Templates
- `GET /api/v1/notification-templates` - List templates
- `POST /api/v1/notification-templates` - Create template
- `GET /api/v1/notification-templates/{template_id}` - Get template
- `PUT /api/v1/notification-templates/{template_id}` - Update template
- `DELETE /api/v1/notification-templates/{template_id}` - Delete template

### Reports
- `GET /api/v1/reports` - List reports
- `POST /api/v1/reports` - Generate report
- `GET /api/v1/reports/{report_id}` - Get report
- `DELETE /api/v1/reports/{report_id}` - Delete report
- `GET /api/v1/reports/{report_id}/download` - Download report

### Scheduled Reports
- `GET /api/v1/scheduled-reports` - List scheduled reports
- `POST /api/v1/scheduled-reports` - Create scheduled report
- `GET /api/v1/scheduled-reports/{id}` - Get scheduled report
- `PUT /api/v1/scheduled-reports/{id}` - Update scheduled report
- `DELETE /api/v1/scheduled-reports/{id}` - Delete scheduled report

### Workflows
- `GET /api/v1/workflows` - List workflows
- `POST /api/v1/workflows` - Create workflow
- `GET /api/v1/workflows/{workflow_id}` - Get workflow
- `PUT /api/v1/workflows/{workflow_id}` - Update workflow
- `DELETE /api/v1/workflows/{workflow_id}` - Delete workflow
- `POST /api/v1/workflows/{workflow_id}/toggle` - Enable/disable workflow

### Tasks
- `GET /api/v1/tasks` - List tasks
- `POST /api/v1/tasks` - Create task
- `GET /api/v1/tasks/{task_id}` - Get task
- `PUT /api/v1/tasks/{task_id}` - Update task
- `DELETE /api/v1/tasks/{task_id}` - Delete task

### Administration
- `GET /api/v1/grades` - List grades
- `POST /api/v1/grades` - Create grade
- `PUT /api/v1/grades/{grade_id}` - Update grade
- `DELETE /api/v1/grades/{grade_id}` - Delete grade
- `GET /api/v1/sections` - List sections
- `POST /api/v1/sections` - Create section
- `PUT /api/v1/sections/{section_id}` - Update section
- `DELETE /api/v1/sections/{section_id}` - Delete section
- `GET /api/v1/users` - List users
- `POST /api/v1/users` - Create user
- `GET /api/v1/users/{user_id}` - Get user
- `PUT /api/v1/users/{user_id}` - Update user
- `DELETE /api/v1/users/{user_id}` - Delete user
- `GET /api/v1/audit-logs` - List audit logs
- `GET /api/v1/settings` - Get settings
- `PUT /api/v1/settings` - Update settings
- `GET /api/v1/academic-years` - List academic years
- `POST /api/v1/academic-years` - Create academic year
- `PUT /api/v1/academic-years/{id}` - Update academic year
- `DELETE /api/v1/academic-years/{id}` - Delete academic year

## Data Storage

This application uses in-memory storage for demonstration purposes. All data is reset when the server restarts. The application is seeded with sample data on startup including:

- 5 sample students across different grades
- 3 grades with 2 sections each
- 4 staff users (admin, teacher, office staff)
- Attendance records for the past week
- Sample notification templates and workflows

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |

## License

MIT License