# Employee Attendance Tracking API

API for managing employee attendance with check-in/check-out, corrections, and reporting.

## Features

- Employee management with roles (employee, manager, hr_admin, system_admin)
- Department management with manager assignments
- Attendance tracking with check-in/check-out
- Automatic late arrival and early checkout detection
- Correction request workflow with approval/rejection
- Team attendance reports and summaries

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t attendance-api .

# Run the container
docker run -p 8000:8000 attendance-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Default Users

The application seeds sample data including these users:

| Email | Password | Role |
|-------|----------|------|
| john.smith@company.com | password123 | manager |
| jane.doe@company.com | password123 | employee |
| sarah.wilson@company.com | password123 | hr_admin |
| michael.brown@company.com | password123 | employee |
| admin@company.com | admin12345 | system_admin |

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - Login and get access token
- `POST /api/v1/auth/logout` - Logout

### Employees
- `GET /api/v1/employees` - List employees
- `POST /api/v1/employees` - Create employee
- `GET /api/v1/employees/{id}` - Get employee
- `PUT /api/v1/employees/{id}` - Update employee
- `DELETE /api/v1/employees/{id}` - Delete employee (soft delete)

### Departments
- `GET /api/v1/departments` - List departments
- `POST /api/v1/departments` - Create department
- `GET /api/v1/departments/{id}` - Get department
- `PUT /api/v1/departments/{id}` - Update department
- `DELETE /api/v1/departments/{id}` - Delete department

### Attendance
- `POST /api/v1/attendance/check-in` - Record check-in
- `POST /api/v1/attendance/check-out` - Record check-out
- `GET /api/v1/attendance/records` - List attendance records
- `GET /api/v1/attendance/records/{id}` - Get attendance record
- `GET /api/v1/attendance/my-records` - Get current user's records
- `GET /api/v1/attendance/today-status` - Get today's status

### Corrections
- `GET /api/v1/corrections` - List corrections
- `POST /api/v1/corrections` - Create correction request
- `GET /api/v1/corrections/{id}` - Get correction
- `POST /api/v1/corrections/{id}/approve` - Approve correction
- `POST /api/v1/corrections/{id}/reject` - Reject correction

### Team Management
- `GET /api/v1/team/attendance` - Get team attendance for a date
- `GET /api/v1/team/summary` - Get team summary statistics

## Business Rules

- Check-in creates a new attendance record for the day
- Check-out updates the existing record with checkout time
- Late threshold: 9:00 AM
- Early checkout threshold: 5:00 PM with less than 8 hours worked
- Corrections can only be created for dates within the last 7 days
- Only pending corrections can be approved or rejected
- Rate limiting: 1 check-in/check-out request per 3 seconds per employee