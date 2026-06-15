# Student Attendance Management System API

RESTful API for automated attendance tracking, digital record management, and real-time reporting.

## Features

- **Multi-tenant Architecture**: Support for multiple institutions
- **User Management**: Administrators, coordinators, instructors, and students
- **Student Records**: Comprehensive student profiles with document management
- **Academic Structure**: Programs, cohorts, courses, and sessions
- **Attendance Tracking**: Multiple check-in methods (QR code, biometric, manual)
- **Leave Management**: Request submission and approval workflow
- **Dashboard & Reports**: Real-time analytics and scheduled reporting
- **Notifications**: System alerts and reminders

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Run the application:
   ```bash
   python app.py
   ```

### Using Docker

```bash
docker build -t attendance-api .
docker run -p 8000:8000 attendance-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Core Entities

| Resource | Endpoints |
|----------|-----------|
| Tenants | GET/POST `/api/v1/tenants`, GET/PUT/DELETE `/api/v1/tenants/{id}` |
| Users | GET/POST `/api/v1/users`, GET/PUT/DELETE `/api/v1/users/{id}` |
| Students | GET/POST `/api/v1/students`, GET/PUT/DELETE `/api/v1/students/{id}` |
| Programs | GET/POST `/api/v1/programs`, GET/PUT/DELETE `/api/v1/programs/{id}` |
| Cohorts | GET/POST `/api/v1/cohorts`, GET/PUT/DELETE `/api/v1/cohorts/{id}` |
| Courses | GET/POST `/api/v1/courses`, GET/PUT/DELETE `/api/v1/courses/{id}` |
| Sessions | GET/POST `/api/v1/sessions`, GET/PUT/DELETE `/api/v1/sessions/{id}` |

### Attendance

| Endpoint | Description |
|----------|-------------|
| GET/POST `/api/v1/attendance` | List/record attendance |
| POST `/api/v1/attendance/check-in/qr` | QR code check-in |
| POST `/api/v1/attendance/check-in/biometric` | Biometric check-in |
| POST `/api/v1/attendance/bulk` | Bulk attendance recording |
| POST `/api/v1/sessions/{id}/qrcode` | Generate session QR code |

### Leave Requests

| Endpoint | Description |
|----------|-------------|
| GET/POST `/api/v1/leave-requests` | List/create leave requests |
| POST `/api/v1/leave-requests/{id}/approve` | Approve request |
| POST `/api/v1/leave-requests/{id}/reject` | Reject request |

### Dashboard & Reports

| Endpoint | Description |
|----------|-------------|
| GET `/api/v1/dashboard/overview` | Dashboard statistics |
| GET `/api/v1/dashboard/attendance-trends` | Attendance trends |
| GET/POST `/api/v1/reports` | List/generate reports |
| GET/POST `/api/v1/report-schedules` | Manage scheduled reports |

### Infrastructure

| Endpoint | Description |
|----------|-------------|
| GET/POST `/api/v1/locations` | Manage locations |
| GET/POST `/api/v1/biometric-devices` | Manage biometric devices |
| GET `/api/v1/audit-logs` | View audit logs |
| GET `/api/v1/notifications` | View notifications |
| GET/PUT `/api/v1/settings/system` | System settings |

## Health Check

```bash
curl http://localhost:8000/api/v1/health
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path for API routes | (empty) |

## Sample Data

The application comes pre-seeded with sample data including:
- 2 tenants (universities)
- Multiple users (admin, instructors, students)
- Programs and cohorts
- Courses and sessions
- Sample attendance records
- Biometric devices and locations