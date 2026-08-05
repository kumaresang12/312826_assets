# Travel Request Management API

API for managing corporate travel requests with approvals, bookings, and notifications.

## Features

- **Employee Management**: Create, update, delete, and list employees with department and manager hierarchy
- **Travel Request Workflow**: Full lifecycle management from draft to approval/rejection/cancellation
- **Multi-level Approvals**: Manager and Finance approval workflows with SLA tracking
- **Activity Logging**: Complete audit trail for all travel request actions
- **Policy Validation**: Automatic detection of policy violations (advance booking, budget thresholds)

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

The API will be available at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t travel-request-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 travel-request-api
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Employees
- `GET /api/v1/employees` - List employees with search and filtering
- `POST /api/v1/employees` - Create new employee
- `GET /api/v1/employees/{id}` - Get employee details
- `PUT /api/v1/employees/{id}` - Update employee
- `DELETE /api/v1/employees/{id}` - Delete employee

### Travel Requests
- `GET /api/v1/travel-requests` - List travel requests with filtering
- `POST /api/v1/travel-requests` - Create new travel request
- `GET /api/v1/travel-requests/{id}` - Get travel request details
- `PUT /api/v1/travel-requests/{id}` - Update travel request (DRAFT/REJECTED only)
- `DELETE /api/v1/travel-requests/{id}` - Delete travel request (DRAFT only)
- `POST /api/v1/travel-requests/{id}/submit` - Submit for approval
- `POST /api/v1/travel-requests/{id}/cancel` - Cancel request

### Approvals
- `GET /api/v1/approvals` - List approval tasks with filtering
- `GET /api/v1/approvals/{id}` - Get approval details
- `POST /api/v1/approvals/{id}/approve` - Approve request
- `POST /api/v1/approvals/{id}/reject` - Reject request

### Activity Logs
- `GET /api/v1/activity-logs` - List activity logs for audit trail
- `GET /api/v1/activity-logs/{id}` - Get specific activity log entry

## Business Rules

### Approval Workflow
1. Travel requests start in DRAFT status
2. Upon submission, requests go to PENDING_MANAGER (or PENDING_FINANCE if >$2000)
3. Manager approval for requests >$2000 triggers FINANCE approval
4. SLA: Manager = 48 hours, Finance = 24 hours

### Policy Validations
- Departure date must be at least 14 days in advance
- Budget thresholds trigger multi-level approval
- Business class selection flagged for trips under $3000

### Status Transitions
- DRAFT → PENDING_MANAGER/PENDING_FINANCE (on submit)
- PENDING_* → APPROVED/REJECTED (on approval action)
- Any (except APPROVED/CANCELLED) → CANCELLED (on cancel)
- REJECTED → DRAFT (on update for resubmission)

## Sample Data

The application comes pre-seeded with:
- 5 employees (CEO, Finance Director, Engineering Manager, 2 Developers)
- 3 travel requests in various states
- 3 approval records
- 4 activity log entries