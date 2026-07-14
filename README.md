# Leave Request Management API

API for managing employee leave requests, approvals, and balances.

## Features

- Create and manage leave requests
- Approval workflow for managers
- Leave balance tracking
- Employee search functionality
- Automatic approval for short sick leave
- Business day calculation for leave duration

## Quick Start

### Using Docker

```bash
# Build and run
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

The API will be available at http://localhost:8000

## API Documentation

- OpenAPI/Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Leave Requests
- `GET /api/v1/leave-requests` - List leave requests with filtering
- `POST /api/v1/leave-requests` - Create new leave request  
- `GET /api/v1/leave-requests/{id}` - Get leave request by ID
- `PUT /api/v1/leave-requests/{id}` - Update leave request
- `DELETE /api/v1/leave-requests/{id}` - Cancel leave request

### Approval Tasks
- `GET /api/v1/approval-tasks` - List approval tasks for current user
- `POST /api/v1/approval-tasks/{id}/approve` - Approve leave request
- `POST /api/v1/approval-tasks/{id}/reject` - Reject leave request

### Leave Balances
- `GET /api/v1/leave-balances` - Get leave balances for current user

### Employees
- `GET /api/v1/employees/search` - Search employees

### Health Check
- `GET /api/v1/health` - Health check endpoint

## Business Rules

- **Auto-approval**: Sick leave ≤ 3 days is automatically approved
- **Balance validation**: Requests are validated against available leave balance
- **Overlap prevention**: Overlapping leave requests are blocked
- **Business days**: Duration calculated excluding weekends
- **Approval workflow**: Most leave types require manager approval
- **Status transitions**: Only pending requests can be updated/cancelled

## Sample Data

The application includes sample employees, leave balances, and requests for testing:

- **Manager**: Sarah Johnson (sarah.johnson@company.com)
- **Employees**: John Smith, Emily Davis, Michael Brown
- **Leave Types**: Annual, Sick, Casual, Sabbatical, Maternity, Paternity
- **Sample Requests**: Pending annual leave and approved sick leave

## Environment Variables

- `APP_BASE_PATH` - Base path for API routes (optional)
- `ENVIRONMENT` - Environment name (development/production)

## Architecture

- **Framework**: FastAPI with Pydantic v2
- **Storage**: In-memory dict (no external database)
- **Structure**: Clean architecture with services layer
- **Validation**: Request/response validation with Pydantic schemas
- **Documentation**: Auto-generated OpenAPI specification