# Leave Request Management API

A FastAPI-based employee leave request management system with two-stage approval workflow.

## Features

- **Employee Management**: Maintain employee records with manager hierarchies
- **Leave Requests**: Submit, update, and track leave requests with approval workflow
- **Leave Balances**: Track annual, sick, and unpaid leave balances with provisional holds
- **Two-Stage Approval**: Manager approval followed by HR approval
- **Real-time Balance Calculation**: Automatic calculation of available leave with provisional holds

## Quick Start

### Using Docker

```bash
# Build and run the container
docker build -t leave-request-api .
docker run -p 8000:8000 leave-request-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, visit:
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

## Core Endpoints

### Leave Requests
- `POST /api/v1/leave-requests` - Create new leave request
- `GET /api/v1/leave-requests` - List leave requests with filtering
- `GET /api/v1/leave-requests/{id}` - Get specific leave request
- `PUT /api/v1/leave-requests/{id}` - Update leave request (SUBMITTED status only)
- `DELETE /api/v1/leave-requests/{id}` - Delete/withdraw leave request
- `POST /api/v1/leave-requests/{id}/approve` - Approve leave request
- `POST /api/v1/leave-requests/{id}/reject` - Reject leave request

### Employees
- `GET /api/v1/employees` - List employees with filtering
- `GET /api/v1/employees/{id}` - Get employee details

### Leave Balances
- `GET /api/v1/leave-balances` - List leave balances
- `GET /api/v1/leave-balances/{employee_id}` - Get employee leave balance
- `PUT /api/v1/leave-balances/{employee_id}` - Update leave balance

## Approval Workflow

Leave requests progress through the following statuses:

1. **SUBMITTED** - Initial submission
2. **PENDING_MANAGER_REVIEW** - Awaiting manager approval
3. **MANAGER_APPROVED** - Manager approved, awaiting HR
4. **PENDING_HR_REVIEW** - Awaiting HR approval
5. **HR_APPROVED** - Final approval, leave confirmed
6. **REJECTED** - Rejected at any stage

## Leave Types

- **ANNUAL**: Requires 7-day advance notice, max 30 consecutive days, excludes weekends
- **SICK**: Allows retroactive submission up to 3 days, includes all calendar days
- **UNPAID**: Requires 14-day advance notice, max 90 days, includes all calendar days

## Balance Management

- **Provisional Holds**: Applied immediately when leave is submitted
- **Available Balance**: Opening + Accrued - Used - Provisional Hold
- **Real-time Calculation**: Balances updated automatically with request status changes

## Sample Data

The application includes sample data for testing:
- 4 employees across different departments
- Leave balances with realistic values
- Sample leave requests in various statuses

## Environment Variables

- `APP_BASE_PATH`: Optional base path for the application (default: "")
- `DEBUG`: Enable debug mode (default: false)

## Architecture

- **FastAPI**: Modern Python web framework
- **In-Memory Storage**: Dict-based data persistence (development)
- **Pydantic**: Request/response validation
- **Uvicorn**: ASGI server

## Development

The application uses an in-memory dictionary for data storage, making it perfect for development and testing. All data is seeded automatically on startup.

For production deployment, consider implementing persistent storage with a database backend.