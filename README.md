# Leave Management API

Employee leave request submission and manager approval workflow API built with FastAPI.

## Features

- **Employee Management**: Create, read, update employee profiles
- **Leave Requests**: Submit, track, and manage leave requests
- **Manager Approval Workflow**: Approve or reject leave requests with comments
- **Leave Balance Tracking**: Track allocated, used, pending, and available leave balances
- **Leave Types**: Support for Annual, Sick, Maternity, Paternity, and Personal leave
- **Business Logic**: Automatic business days calculation, balance validation, and status management

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run
docker build -t leave-management-api .
docker run -p 8000:8000 leave-management-api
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

- **Interactive API Docs**: `http://localhost:8000/docs`
- **OpenAPI Schema**: `http://localhost:8000/openapi.json`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Endpoints

### Employees
- `GET /api/v1/employees` - List employees with filtering and search
- `POST /api/v1/employees` - Create new employee
- `GET /api/v1/employees/{id}` - Get employee details
- `PUT /api/v1/employees/{id}` - Update employee
- `GET /api/v1/employees/{id}/leave-balance` - Get employee leave balances

### Leave Requests
- `GET /api/v1/leave-requests` - List leave requests with filtering
- `POST /api/v1/leave-requests` - Create new leave request
- `GET /api/v1/leave-requests/{id}` - Get leave request details
- `PUT /api/v1/leave-requests/{id}` - Update leave request
- `DELETE /api/v1/leave-requests/{id}` - Delete leave request
- `POST /api/v1/leave-requests/{id}/approve` - Approve leave request
- `POST /api/v1/leave-requests/{id}/reject` - Reject leave request

### Leave Types
- `GET /api/v1/leave-types` - List available leave types

## Business Rules

- **Request Numbers**: Auto-generated in format `LR-YYYY-NNNNN`
- **Business Days**: Calculated excluding weekends
- **Balance Validation**: Prevents requests exceeding available balance
- **Status Workflow**: DRAFT → SUBMITTED → APPROVED/REJECTED
- **Manager Assignment**: Automatically set from employee hierarchy
- **Date Validation**: End date must be after start date

## Sample Data

The application includes sample data for testing:
- **Manager**: Sarah Johnson (Engineering)
- **Employees**: John Smith, Emily Davis (Engineering), Michael Brown (Marketing)
- **Leave Types**: Annual (25 days), Sick (10 days), Maternity (90 days), Paternity (14 days), Personal (5 days)
- **Sample Requests**: Pre-created leave requests for demonstration

## Data Storage

This implementation uses an in-memory dictionary for data storage. Data is reset when the application restarts. For production use, integrate with a persistent database system.

## Environment Variables

- `APP_BASE_PATH`: Base path prefix for all routes (optional)
- `DEBUG`: Enable debug mode (default: false)

## Technology Stack

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **Uvicorn**: ASGI server
- **Python 3.11+**: Runtime environment

## Development

```bash
# Run with auto-reload for development
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

## License

This project is provided as-is for demonstration purposes.