# Student Record Management System API

API for managing student records, attendance tracking, and administrative dashboards.

## Features

- **Student Management**: Create, update, delete, and search student records
- **Attendance Tracking**: Record daily attendance, bulk imports, and corrections with audit trail
- **Emergency Contacts**: Manage emergency contact information for each student
- **Class Management**: Organize students into classes with assigned teachers
- **Dashboard & Analytics**: View attendance statistics, trends, and chronic absenteeism alerts
- **Notifications**: Send absence notifications to parents/guardians
- **Reports**: Generate and schedule attendance and directory reports
- **Audit Logging**: Track all changes to student and attendance records
- **User Management**: Manage administrators, teachers, and staff accounts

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
docker build -t student-records-api .

# Run the container
docker run -p 8000:8000 student-records-api
```

## API Documentation

Once the server is running, access the interactive API documentation at:

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health Check
- `GET /api/v1/health` - Health check endpoint

### Students
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Create a new student
- `GET /api/v1/students/{id}` - Get student by ID
- `PUT /api/v1/students/{id}` - Update student
- `DELETE /api/v1/students/{id}` - Delete student
- `POST /api/v1/students/bulk-import` - Import students from CSV
- `GET /api/v1/students/duplicates` - List potential duplicate records
- `POST /api/v1/students/merge` - Merge duplicate records
- `GET /api/v1/students/export` - Export students to file
- `GET /api/v1/students/{id}/attendance-summary` - Get student attendance summary
- `GET /api/v1/students/{id}/audit-logs` - Get student audit logs

### Emergency Contacts
- `GET /api/v1/emergency-contacts` - List emergency contacts
- `POST /api/v1/emergency-contacts` - Create emergency contact
- `GET /api/v1/emergency-contacts/{id}` - Get emergency contact
- `PUT /api/v1/emergency-contacts/{id}` - Update emergency contact
- `DELETE /api/v1/emergency-contacts/{id}` - Delete emergency contact

### Classes
- `GET /api/v1/classes` - List classes
- `POST /api/v1/classes` - Create a class
- `GET /api/v1/classes/{id}` - Get class by ID
- `PUT /api/v1/classes/{id}` - Update class
- `DELETE /api/v1/classes/{id}` - Delete class
- `GET /api/v1/classes/{id}/students` - List students in a class

### Attendance
- `GET /api/v1/attendance` - List attendance records
- `POST /api/v1/attendance` - Create attendance record
- `POST /api/v1/attendance/bulk` - Bulk create attendance
- `GET /api/v1/attendance/{id}` - Get attendance record
- `PUT /api/v1/attendance/{id}` - Update attendance record
- `DELETE /api/v1/attendance/{id}` - Delete attendance record
- `GET /api/v1/attendance/export` - Export attendance records

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/attendance-trends` - Get attendance trends
- `GET /api/v1/dashboard/chronic-absenteeism` - Get chronic absenteeism alerts

### Users
- `GET /api/v1/users` - List users
- `POST /api/v1/users` - Create user
- `GET /api/v1/users/{id}` - Get user
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Delete user

### Notifications
- `GET /api/v1/notifications` - List notifications
- `POST /api/v1/notifications` - Create notification
- `GET /api/v1/notifications/{id}` - Get notification
- `PUT /api/v1/notifications/{id}` - Update notification
- `POST /api/v1/notifications/{id}/resend` - Resend notification

### Reports
- `GET /api/v1/reports` - List reports
- `POST /api/v1/reports` - Generate report
- `GET /api/v1/reports/{id}` - Get report
- `DELETE /api/v1/reports/{id}` - Delete report
- `GET /api/v1/reports/{id}/download` - Download report

### Scheduled Reports
- `GET /api/v1/scheduled-reports` - List scheduled reports
- `POST /api/v1/scheduled-reports` - Create scheduled report
- `GET /api/v1/scheduled-reports/{id}` - Get scheduled report
- `PUT /api/v1/scheduled-reports/{id}` - Update scheduled report
- `DELETE /api/v1/scheduled-reports/{id}` - Delete scheduled report

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs

### Settings
- `GET /api/v1/settings` - Get system settings
- `PUT /api/v1/settings` - Update system settings

### Academic Years
- `GET /api/v1/academic-years` - List academic years
- `POST /api/v1/academic-years` - Create academic year
- `GET /api/v1/academic-years/{id}` - Get academic year
- `PUT /api/v1/academic-years/{id}` - Update academic year
- `DELETE /api/v1/academic-years/{id}` - Delete academic year

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path for the API | (empty) |

## Data Storage

This application uses in-memory storage. All data is lost when the server restarts. The application comes pre-seeded with sample data including:

- 3 users (admin, 2 teachers)
- 2 classes
- 4 students
- Emergency contacts
- 5 days of attendance records
- Sample notifications and scheduled reports

## License

MIT