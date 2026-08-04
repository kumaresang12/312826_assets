# Leave Management System API

A comprehensive leave management system with configurable policies, approval workflows, and Workday integration built with FastAPI.

## Features

- **Leave Requests**: Create, update, approve, and reject employee leave requests
- **Leave Balances**: Track accrued, used, and available leave balances per employee
- **Leave Types**: Configurable leave policies with different accrual methods
- **Approval Workflows**: Queue-based approval system with SLA tracking
- **Business Logic**: Automatic duration calculation, balance validation, and status management

## Quick Start

### Using Docker

```bash
# Build and run the container
docker build -t leave-management-system .
docker run -p 8000:8000 leave-management-system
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

## API Endpoints

### Leave Requests
- `GET /api/v1/leave-requests` - List leave requests with filtering
- `POST /api/v1/leave-requests` - Create new leave request
- `GET /api/v1/leave-requests/{id}` - Get leave request details
- `PUT /api/v1/leave-requests/{id}` - Update leave request
- `DELETE /api/v1/leave-requests/{id}` - Delete leave request
- `POST /api/v1/leave-requests/{id}/approve` - Approve leave request
- `POST /api/v1/leave-requests/{id}/reject` - Reject leave request

### Leave Balances
- `GET /api/v1/leave-balances` - List employee leave balances
- `GET /api/v1/leave-balances/{id}` - Get leave balance details
- `PUT /api/v1/leave-balances/{id}` - Update leave balance (admin)

### Leave Types
- `GET /api/v1/leave-types` - List leave type configurations
- `POST /api/v1/leave-types` - Create new leave type
- `GET /api/v1/leave-types/{id}` - Get leave type details
- `PUT /api/v1/leave-types/{id}` - Update leave type configuration
- `DELETE /api/v1/leave-types/{id}` - Delete leave type

### Approval Queue
- `GET /api/v1/approvals` - Get approval queue for manager

## Data Model

### Leave Request Statuses
- `draft` - Initial state, can be edited
- `submitted` - Submitted for approval
- `pending_approval` - In approval workflow
- `approved` - Approved and processed
- `rejected` - Rejected by approver
- `returned` - Returned to employee for changes
- `cancelled` - Cancelled by employee
- `processed` - Synced to Workday

### Leave Types
- **Accrual Methods**: `monthly`, `annual`, `manual`, `formula`
- **Regional Policies**: Support for different regional leave policies
- **Approval Requirements**: Configurable approval workflows

### Business Rules
- Leave requests can only be edited when status is `draft` or `returned`
- Available balance must be sufficient before approving requests
- Business days calculation excludes weekends
- SLA tracking for approval workflows (3 business days default)
- Automatic Workday sync on approval

## Sample Data

The application includes sample data for testing:
- 4 employees with various roles
- 4 leave types (Annual, Sick, Personal, Maternity)
- Initial leave balances for all employees
- Sample leave requests in different statuses

## Configuration

Environment variables can be set via `.env` file:

```bash
# Copy example configuration
cp .env.example .env

# Edit configuration
APP_BASE_PATH=""  # Base path for deployment
DEFAULT_SLA_DAYS=3  # Approval SLA in business days
```

## Development

### Project Structure
```
src/
├── __init__.py
├── main.py              # FastAPI application
├── schemas.py           # Pydantic request/response models
├── routes/
│   └── api.py           # API route handlers
├── services/
│   └── core.py          # Business logic and data operations
└── database.py          # In-memory data store
```

### Data Storage
This implementation uses an in-memory dictionary for data storage. In production, this would be replaced with a proper database like PostgreSQL.

### Testing
The API includes comprehensive error handling and input validation using Pydantic models. All endpoints return appropriate HTTP status codes and error messages.

## Deployment

The application is containerized and ready for deployment to any container platform:

```bash
# Build production image
docker build -t leave-management-system:latest .

# Deploy to your container platform
# (instructions vary by platform)
```

For production deployment, consider:
- Adding a proper database (PostgreSQL, MySQL)
- Implementing authentication and authorization
- Adding logging and monitoring
- Setting up proper environment configuration
- Implementing actual Workday integration