# Student Record Management System API

API for student records management, attendance tracking, and administrative dashboards.

## Features

- **Student Management**: Create, update, delete, and search student records
- **Attendance Tracking**: Mark daily attendance with status (present, absent, late, leave)
- **Emergency Contacts**: Manage emergency contacts for each student
- **Class Management**: Organize students into classes with teacher assignments
- **Dashboard & Analytics**: View attendance trends and chronic absenteeism alerts
- **Notifications**: Send absence notifications to parents
- **Reports**: Generate and schedule attendance and student reports
- **Audit Trail**: Track all changes to student and attendance records

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`.

### Using Docker

```bash
# Build the image
docker build -t student-records-api .

# Run the container
docker run -p 8000:8000 student-records-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Key Endpoints

### Students
- `GET /api/v1/students` - List all students
- `POST /api/v1/students` - Create a student
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student
- `DELETE /api/v1/students/{id}` - Delete student

### Attendance
- `GET /api/v1/attendance` - List attendance records
- `POST /api/v1/attendance` - Mark single attendance
- `POST /api/v1/attendance/bulk` - Bulk mark attendance

### Classes
- `GET /api/v1/classes` - List classes
- `POST /api/v1/classes` - Create class
- `POST /api/v1/classes/{id}/students` - Enroll student

### Dashboard
- `GET /api/v1/dashboard/stats` - Dashboard statistics
- `GET /api/v1/dashboard/attendance-trends` - Attendance trends
- `GET /api/v1/dashboard/chronic-absenteeism` - Chronic absentee alerts

### Health Check
- `GET /api/v1/health` - Service health status

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |

## Data Storage

This API uses in-memory storage. Data persists for the lifetime of the server process. Sample data is automatically seeded on startup.

## License

MIT