# Travel Request Management API

API for managing corporate travel requests with policy compliance validation and approval workflows.

## Features

- **Travel Request Management**: Create, update, submit, and cancel travel requests
- **Multi-destination Support**: Add up to 10 destinations per request
- **Compliance Validation**: Automatic policy compliance checking
- **Approval Workflows**: Multi-level approval based on cost and compliance
- **Expense Estimation**: Automated cost breakdown with budget analysis
- **Employee Management**: Employee lookup with travel grade entitlements
- **Dashboard Statistics**: Real-time metrics and reporting

## Quick Start

### Using Docker

```bash
docker build -t travel-request-api .
docker run -p 8000:8000 travel-request-api
```

### Using Python

```bash
pip install -r requirements.txt
python app.py
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Travel Requests
- `GET /api/v1/travel-requests` - List all travel requests (with filtering)
- `POST /api/v1/travel-requests` - Create a new travel request
- `GET /api/v1/travel-requests/{id}` - Get travel request details
- `PUT /api/v1/travel-requests/{id}` - Update a travel request
- `DELETE /api/v1/travel-requests/{id}` - Delete a travel request
- `POST /api/v1/travel-requests/{id}/submit` - Submit for approval
- `POST /api/v1/travel-requests/{id}/cancel` - Cancel a request

### Destinations
- `GET /api/v1/travel-requests/{id}/destinations` - List destinations
- `POST /api/v1/travel-requests/{id}/destinations` - Add a destination
- `PUT /api/v1/travel-requests/{id}/destinations/{dest_id}` - Update destination
- `DELETE /api/v1/travel-requests/{id}/destinations/{dest_id}` - Remove destination

### Expense Estimate
- `GET /api/v1/travel-requests/{id}/expense-estimate` - Get cost estimate

### Approvals
- `GET /api/v1/approvals` - List approval tasks
- `GET /api/v1/approvals/{id}` - Get approval details
- `POST /api/v1/approvals/{id}/approve` - Approve a request
- `POST /api/v1/approvals/{id}/reject` - Reject a request

### Employees
- `GET /api/v1/employees` - List employees
- `GET /api/v1/employees/{id}` - Get employee details

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |

## Data Model

### Travel Request
- Supports draft, pending_validation, pending_approval, approved, rejected, cancelled statuses
- Auto-generates request ID in format TR-YYYYMMDD-XXXX

### Destinations
- Maximum 10 destinations per request
- Supports international travel flagging
- Automatic night calculation

### Approvals
- Multi-level workflow (manager, finance, department_head, vp, exception)
- Based on estimated cost thresholds and compliance status

### Employees
- Travel grade determines entitlements (1-10 scale)
- Flight class: economy (1-5), business (6-8), first (9+)
- Hotel tier: budget (1-3), standard (4-7), premium (8+)

## Sample Data

The API comes pre-loaded with sample data including:
- 5 employees across Sales, Engineering, and Marketing departments
- 3 travel requests in various statuses
- Associated destinations and approvals