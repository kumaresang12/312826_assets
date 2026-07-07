# Time Tracking & Attendance Management API

API for employee attendance, scheduling, overtime management, and payroll integration.

## Features

- **Employee Management**: CRUD operations for employee records with department and group filtering
- **Attendance Tracking**: Clock in/out functionality with automatic status calculation
- **Schedule Management**: Shift scheduling with conflict detection and hour calculations
- **Overtime Requests**: Submit and approve overtime requests with eligibility validation
- **Reporting**: Attendance summary reports with aggregated metrics

## Quick Start

### Prerequisites

- Python 3.11+
- Docker (optional)

### Local Development

1. **Clone and setup**:
   ```bash
   git clone <repository-url>
   cd time-tracking-api
   python -m pip install -r requirements.txt
   ```

2. **Run the application**:
   ```bash
   python app.py
   ```

3. **Access the API**:
   - API Base URL: `http://localhost:8000/api/v1`
   - Health Check: `http://localhost:8000/api/v1/health`
   - API Documentation: `http://localhost:8000/docs`

### Docker

1. **Build and run**:
   ```bash
   docker build -t time-tracking-api .
   docker run -p 8000:8000 time-tracking-api
   ```

## API Endpoints

### Employees
- `GET /api/v1/employees` - List employees with filtering
- `POST /api/v1/employees` - Create new employee
- `GET /api/v1/employees/{id}` - Get employee details
- `PUT /api/v1/employees/{id}` - Update employee
- `DELETE /api/v1/employees/{id}` - Delete employee (soft delete)

### Attendance
- `GET /api/v1/attendance` - List attendance records
- `POST /api/v1/attendance` - Create attendance record (clock in/out)
- `GET /api/v1/attendance/{id}` - Get attendance record
- `PUT /api/v1/attendance/{id}` - Update attendance record

### Schedules
- `GET /api/v1/schedules` - List shift schedules
- `POST /api/v1/schedules` - Create schedule
- `GET /api/v1/schedules/{id}` - Get schedule details
- `PUT /api/v1/schedules/{id}` - Update schedule
- `DELETE /api/v1/schedules/{id}` - Delete schedule

### Overtime Requests
- `GET /api/v1/overtime-requests` - List overtime requests
- `POST /api/v1/overtime-requests` - Submit overtime request
- `GET /api/v1/overtime-requests/{id}` - Get request details
- `PUT /api/v1/overtime-requests/{id}` - Approve/reject request

### Reports
- `GET /api/v1/reports/attendance-summary` - Generate attendance summary report

## Data Model

### Employee Groups
- `full_time` - Full-time employees
- `part_time` - Part-time employees  
- `contractor` - Contract workers
- `union` - Union members
- `exempt` - Exempt from overtime
- `non_exempt` - Non-exempt (eligible for overtime)

### Attendance Status
- `present` - Employee present and on time
- `absent` - Employee absent
- `late` - Employee arrived late
- `early_departure` - Employee left early

### Punch Types
- `clock_in` - Start of work period
- `clock_out` - End of work period
- `break_start` - Start of break
- `break_end` - End of break

## Business Rules

### Attendance
- Prevents duplicate punches within 1-minute window
- Automatically calculates work hours from clock in/out pairs
- Overtime calculated for hours beyond 8 per day
- Status determined by comparing punch time to scheduled shift

### Scheduling
- Employees cannot have overlapping shifts on the same date
- Scheduled hours calculated as (end_time - start_time - break_duration)
- Minimum 8-hour rest period between consecutive shifts

### Overtime
- Only overtime-eligible employees can submit requests
- Requests cannot be for past dates
- Approval workflow: pending → approved/rejected
- Minimum overtime request: 0.25 hours (15 minutes)

## Sample Data

The application includes sample data for testing:

- **3 employees** across different departments and employee groups
- **2 schedules** for the current and next day
- **2 attendance records** showing clock in/out with late arrival
- **1 overtime request** in pending status

## Environment Variables

Configure via `.env` file:

```env
# App Configuration
APP_BASE_PATH=""          # Base path for API (for reverse proxy)
ENVIRONMENT="development"  # Environment name
API_TITLE="Time Tracking & Attendance Management API"
API_VERSION="1.0.0"
```

## Architecture

- **FastAPI** web framework with automatic OpenAPI documentation
- **Pydantic v2** for request/response validation and serialization
- **In-memory storage** using Python dictionaries (no database required)
- **UUID-based** primary keys for all entities
- **ISO-8601** timestamp formatting for all datetime fields

## Development

### Project Structure
```
src/
├── __init__.py
├── database.py          # In-memory store management
├── models.py            # Entity collection definitions
├── schemas.py           # Pydantic request/response models
├── main.py              # FastAPI application setup
├── routes/
│   ├── __init__.py
│   └── api.py           # API route handlers
└── services/
    ├── __init__.py
    └── core.py           # Business logic and CRUD operations
```

### Key Design Decisions

1. **In-memory storage**: Simplifies deployment and testing - no database setup required
2. **Soft delete for employees**: Preserves referential integrity with attendance/schedule records
3. **Computed fields**: Status, hours, and names calculated at runtime for consistency
4. **Idempotent seeding**: Sample data only created if collections are empty
5. **UUID primary keys**: Ensures uniqueness across distributed systems

### Adding New Features

1. Define Pydantic schemas in `schemas.py`
2. Add collection key to `ENTITY_KEYS` in `models.py`
3. Implement CRUD functions in `core.py`
4. Create API routes in `api.py`
5. Update seed data if needed

## License

MIT License - see LICENSE file for details.