# Employee Attendance Tracking API

API for employee attendance tracking with check-in/out, attendance logs, and correction requests.

## Features

- **Employee Management**: Create, read, update, and delete employees
- **Department Management**: Organize employees into departments
- **Attendance Tracking**: Check-in and check-out functionality with automatic status detection
- **Correction Requests**: Submit and approve/reject attendance corrections
- **Dashboard**: Real-time attendance summary and statistics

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

### Docker

1. Build the image:
```bash
docker build -t employee-attendance-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 employee-attendance-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Default Credentials

The following test accounts are created on startup:

| Email | Password | Role |
|-------|----------|------|
| admin@company.com | password123 | system_admin |
| sarah.johnson@company.com | password123 | hr_admin |
| john.smith@company.com | password123 | manager |
| mike.wilson@company.com | password123 | employee |
| emily.davis@company.com | password123 | employee |

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - Login and get JWT token
- `POST /api/v1/auth/logout` - Logout

### Employees
- `GET /api/v1/employees` - List employees
- `POST /api/v1/employees` - Create employee
- `GET /api/v1/employees/{id}` - Get employee
- `PUT /api/v1/employees/{id}` - Update employee
- `DELETE /api/v1/employees/{id}` - Delete employee

### Attendance
- `POST /api/v1/attendance/check-in` - Record check-in
- `POST /api/v1/attendance/check-out` - Record check-out
- `GET /api/v1/attendance/today` - Get today's attendance status
- `GET /api/v1/attendance/records` - List attendance records
- `GET /api/v1/attendance/records/{id}` - Get attendance record

### Correction Requests
- `GET /api/v1/correction-requests` - List correction requests
- `POST /api/v1/correction-requests` - Create correction request
- `GET /api/v1/correction-requests/{id}` - Get correction request
- `PUT /api/v1/correction-requests/{id}` - Update correction request (approve/reject)

### Departments
- `GET /api/v1/departments` - List departments
- `POST /api/v1/departments` - Create department
- `GET /api/v1/departments/{id}` - Get department
- `PUT /api/v1/departments/{id}` - Update department
- `DELETE /api/v1/departments/{id}` - Delete department

### Dashboard
- `GET /api/v1/dashboard/summary` - Get attendance summary

### Health
- `GET /api/v1/health` - Health check

## Business Rules

- **Late Threshold**: Check-ins after 9:00 AM are marked as "late"
- **Early Checkout**: Check-outs before 5:00 PM are marked as "early_checkout"
- **Duplicate Prevention**: Only one check-in per employee per day
- **Correction Flow**: Corrections must be approved by managers or HR admins