# Employee Attendance Tracking API

API for managing employee attendance, check-ins/check-outs, and leave requests.

## Features

- Employee management (CRUD operations)
- Attendance tracking (check-in/check-out)
- Leave request management with approval workflow
- Leave balance tracking per employee per year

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

Once running, access:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Employees
- `GET /api/v1/employees` - List all employees
- `POST /api/v1/employees` - Create a new employee
- `GET /api/v1/employees/{id}` - Get employee by ID
- `PUT /api/v1/employees/{id}` - Update an employee
- `DELETE /api/v1/employees/{id}` - Deactivate an employee

### Attendance
- `GET /api/v1/attendance` - List attendance records
- `POST /api/v1/attendance/check-in` - Record check-in
- `POST /api/v1/attendance/{id}/check-out` - Record check-out
- `GET /api/v1/attendance/summary` - Get attendance summary

### Leave Requests
- `GET /api/v1/leave-requests` - List leave requests
- `POST /api/v1/leave-requests` - Submit leave request
- `GET /api/v1/leave-requests/{id}` - Get leave request
- `PUT /api/v1/leave-requests/{id}` - Update leave request
- `DELETE /api/v1/leave-requests/{id}` - Cancel leave request
- `POST /api/v1/leave-requests/{id}/approve` - Approve request
- `POST /api/v1/leave-requests/{id}/reject` - Reject request
- `POST /api/v1/leave-requests/{id}/request-changes` - Request changes

### Leave Balances
- `GET /api/v1/leave-balances` - List all balances
- `GET /api/v1/leave-balances/{employee_id}` - Get employee balance
- `PUT /api/v1/leave-balances/{employee_id}` - Update balance

## Data Storage

This application uses in-memory storage. Data persists while the application is running but resets on restart.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes