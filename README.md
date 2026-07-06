# Leave Management API

Employee leave management system with approval workflows built with FastAPI.

## Features

- **Employee Management**: Create, read, update, and delete employee records
- **Leave Requests**: Submit, track, and manage leave requests with approval workflows  
- **Leave Balances**: Track remaining leave days by type and year
- **Approval Workflows**: Manager and HR approval flows based on leave type
- **Calendar View**: Team calendar showing approved leave periods
- **Blackout Dates**: Define company-wide or department-specific no-leave periods
- **Pagination & Filtering**: Efficient data browsing with search and filters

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

# Run the server
python app.py
```

The API will be available at http://localhost:8000

## API Documentation

- **Interactive docs**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **Health check**: http://localhost:8000/api/v1/health

## Key Endpoints

### Employees
- `GET /api/v1/employees` - List employees with filtering
- `POST /api/v1/employees` - Create new employee  
- `GET /api/v1/employees/{id}` - Get employee details
- `PUT /api/v1/employees/{id}` - Update employee
- `DELETE /api/v1/employees/{id}` - Delete employee
- `GET /api/v1/employees/{id}/balance` - Get leave balances

### Leave Requests
- `GET /api/v1/leave-requests` - List requests with filtering
- `POST /api/v1/leave-requests` - Submit new request
- `GET /api/v1/leave-requests/{id}` - Get request details
- `PUT /api/v1/leave-requests/{id}` - Update pending request
- `DELETE /api/v1/leave-requests/{id}` - Cancel request
- `POST /api/v1/leave-requests/{id}/approve` - Approve request
- `POST /api/v1/leave-requests/{id}/reject` - Reject request

### Calendar & Approvals
- `GET /api/v1/calendar` - Team leave calendar
- `GET /api/v1/approvals` - Pending approvals
- `GET /api/v1/blackout-dates` - Blackout periods
- `POST /api/v1/blackout-dates` - Create blackout period

## Business Rules

### Leave Types & Balances
- **Annual**: 20 days per year
- **Sick**: 12 days per year
- **Maternity**: 126 days (6 months)
- **Paternity**: 14 days (2 weeks)  
- **Compassionate**: 3 days per occurrence

### Approval Workflows
- **Annual/Sick**: Manager approval only
- **Maternity/Paternity/Compassionate**: Manager + HR approval

### Notice Periods
- **Annual**: 2 weeks advance notice
- **Sick**: Same day allowed
- **Maternity/Paternity**: 1 month advance notice

## Sample Data

The system includes sample data on startup:
- HR admin (Sarah Wilson)
- Manager (John Smith) 
- 3 employees (Alice, Bob, Emma)
- Sample leave requests and approvals
- Year-end blackout period

## Data Storage

Uses in-memory storage for simplicity. Data persists during the application lifecycle but resets on restart. For production use, integrate with a proper database.

## Environment Variables

Copy `.env.example` to `.env` and customize:

- `APP_BASE_PATH`: URL prefix for deployment behind a proxy
- `PORT`: Custom port (default: 8000)
- `ENVIRONMENT`: Environment name

## Development

The API uses FastAPI with:
- Pydantic v2 for request/response validation
- In-memory dict storage (no database required)
- Automatic OpenAPI documentation
- CORS enabled for frontend integration

### Project Structure

```
src/
├── main.py              # FastAPI app setup
├── database.py          # In-memory store
├── models.py            # Entity keys  
├── schemas.py           # Pydantic models
├── routes/api.py        # API endpoints
└── services/core.py     # Business logic
```

## Docker Support

The included Dockerfile creates a production-ready image:
- Based on Python 3.11 slim
- Optimized layer caching
- Runs on port 8000
- No external dependencies