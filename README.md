# Leave Management System API

A comprehensive leave management system with approval workflows and balance tracking, built with FastAPI.

## Features

- **Employee Management**: Create, update, and manage employee records with hierarchical relationships
- **Leave Requests**: Submit, track, and manage leave requests with approval workflows
- **Leave Balances**: Automatic balance tracking and entitlement management
- **Approval Workflows**: Multi-level approval process (manager + HR for certain leave types)
- **Balance Validation**: Prevents over-allocation of leave days
- **Business Days**: Accurate calculation excluding weekends

## Leave Types & Entitlements

- **Annual Leave**: 20 days/year (manager approval)
- **Sick Leave**: 12 days/year (manager approval, emergency same-day allowed)
- **Maternity Leave**: 182 days (manager + HR approval)
- **Paternity Leave**: 14 days (manager + HR approval)
- **Compassionate Leave**: 3 days per occurrence (manager + HR approval)

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t leave-management .
docker run -p 8000:8000 leave-management
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Start development server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **Interactive Docs**: http://localhost:8000/docs
- **OpenAPI Schema**: http://localhost:8000/openapi.json
- **Health Check**: http://localhost:8000/api/v1/health

## Data Storage

This implementation uses in-memory storage for demonstration purposes. All data is seeded automatically on startup with sample employees, leave requests, and balances.

## API Endpoints

### Employees
- `GET /api/v1/employees` - List employees with filtering and pagination
- `POST /api/v1/employees` - Create new employee
- `GET /api/v1/employees/{id}` - Get employee details
- `PUT /api/v1/employees/{id}` - Update employee
- `DELETE /api/v1/employees/{id}` - Deactivate employee

### Leave Requests
- `GET /api/v1/leave-requests` - List leave requests with filtering
- `POST /api/v1/leave-requests` - Submit leave request
- `GET /api/v1/leave-requests/{id}` - Get request details
- `PUT /api/v1/leave-requests/{id}` - Update pending request
- `DELETE /api/v1/leave-requests/{id}` - Cancel request
- `POST /api/v1/leave-requests/{id}/approve` - Approve request
- `POST /api/v1/leave-requests/{id}/reject` - Reject request

### Leave Balances
- `GET /api/v1/leave-balances` - View leave balances

## Business Rules

### Approval Workflow
1. **Single-level**: Annual and sick leave require manager approval only
2. **Two-level**: Maternity, paternity, and compassionate leave require manager + HR approval

### Balance Management
- Balances are automatically created for new employees
- Leave days are deducted only upon final approval
- Cancelled/rejected requests restore any deducted balance
- Insufficient balance prevents request submission (except sick leave emergencies)

### Date Validation
- Start date must be ≤ end date
- Business days calculation excludes weekends
- Annual leave requires advance notice (start date ≥ today)
- Sick/compassionate leave allows same-day requests

## Sample Data

The system seeds with 5 sample employees across different departments and roles, plus sample leave requests demonstrating various scenarios.

## Environment Variables

- `APP_BASE_PATH`: Base path prefix for all routes (optional)
- `DEBUG`: Enable debug mode (default: false)
- `ENVIRONMENT`: Runtime environment (default: production)

## Development

The application follows a clean architecture pattern:

- `src/main.py`: FastAPI application setup and middleware
- `src/routes/api.py`: API route handlers
- `src/schemas.py`: Pydantic models for request/response validation
- `src/services/core.py`: Business logic and data operations
- `src/database.py`: In-memory data store management

## Production Considerations

For production deployment, consider:

- Replace in-memory storage with persistent database (PostgreSQL recommended)
- Implement proper authentication and authorization
- Add comprehensive logging and monitoring
- Configure environment-specific settings
- Set up proper CORS policies
- Add rate limiting and request validation
- Implement audit trails for leave actions

## License

This project is for demonstration purposes. Customize according to your organization's requirements.