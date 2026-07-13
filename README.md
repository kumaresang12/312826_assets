# Hospital Management System API

A FastAPI-based hospital management system for managing doctor scheduling, staff, billing, and payments.

## Features

- **Doctor Management**: Create, read, update, and delete doctor records with specializations
- **Schedule Management**: Manage doctor schedules with availability tracking
- **Billing System**: Handle patient billing with status tracking and overdue detection
- **In-Memory Storage**: Uses in-memory data store for development and testing
- **RESTful API**: Full REST API with OpenAPI documentation

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t hospital-management-api .
docker run -p 8000:8000 hospital-management-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at:
- **API Base**: http://localhost:8000/api/v1
- **Interactive Docs**: http://localhost:8000/docs
- **Health Check**: http://localhost:8000/api/v1/health

## API Endpoints

### Doctors
- `GET /api/v1/doctors` - List all doctors (with filtering and pagination)
- `POST /api/v1/doctors` - Create new doctor
- `GET /api/v1/doctors/{id}` - Get doctor by ID
- `PUT /api/v1/doctors/{id}` - Update doctor
- `DELETE /api/v1/doctors/{id}` - Delete doctor

### Schedules
- `GET /api/v1/schedules` - List doctor schedules (with filtering and pagination)
- `POST /api/v1/schedules` - Create new schedule slot
- `GET /api/v1/schedules/{id}` - Get schedule by ID
- `PUT /api/v1/schedules/{id}` - Update schedule
- `DELETE /api/v1/schedules/{id}` - Delete schedule

### Bills
- `GET /api/v1/bills` - List billing records (with filtering and pagination)
- `POST /api/v1/bills` - Create new bill
- `GET /api/v1/bills/{id}` - Get bill by ID
- `PUT /api/v1/bills/{id}` - Update bill
- `DELETE /api/v1/bills/{id}` - Delete bill

## Sample Data

The application comes pre-loaded with sample data including:
- 4 doctors across different specializations (cardiology, neurology, pediatrics, orthopedics)
- Multiple schedule slots for upcoming days
- Various billing records in different statuses (draft, sent, paid, overdue)

## Data Models

### Doctor
- **Specializations**: cardiology, neurology, orthopedics, pediatrics, general
- **Status**: active, inactive, on_leave
- **Unique constraints**: email, license_number

### Schedule
- **Status**: available, booked, blocked
- **Validation**: end_time must be after start_time
- **Relationships**: linked to doctor records

### Bill
- **Status**: draft, sent, paid, overdue, cancelled
- **Features**: auto-generated bill numbers (BILL-0001 format)
- **Computed fields**: is_overdue based on due_date and status

## Environment Variables

- `APP_BASE_PATH`: Base path for the application (optional)

## Development

### Project Structure

```
hospital-management-api/
├── src/
│   ├── main.py              # FastAPI application and routes
│   ├── database.py          # In-memory data store
│   ├── models.py            # Data model definitions
│   ├── schemas.py           # Pydantic request/response schemas
│   ├── routes/
│   │   └── api.py           # API endpoint handlers
│   └── services/
│       └── core.py          # Business logic and CRUD operations
├── app.py                   # Application entry point
├── requirements.txt         # Python dependencies
├── Dockerfile              # Container configuration
└── README.md               # This file
```

### Key Features

- **Validation**: Comprehensive input validation using Pydantic
- **Error Handling**: Proper HTTP error codes and messages
- **Pagination**: Built-in pagination for list endpoints
- **Filtering**: Search and filter capabilities
- **Business Rules**: Enforces hospital management business logic
- **CORS Support**: Configured for frontend integration

### Running Tests

The API can be tested using the interactive documentation at `/docs` or with tools like curl:

```bash
# Health check
curl http://localhost:8000/api/v1/health

# List doctors
curl http://localhost:8000/api/v1/doctors

# Create a new doctor
curl -X POST http://localhost:8000/api/v1/doctors \
  -H "Content-Type: application/json" \
  -d '{"name": "Dr. Test", "specialization": "general", "email": "test@example.com", "phone": "555-0000"}'