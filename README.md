# Hospital Management API

REST API for hospital management system covering patients, appointments, staff, and lab results.

## Features

- **Patient Management**: Register, update, and manage patient records with medical record numbers (MRN)
- **Appointment Scheduling**: Schedule appointments with doctors, prevent double-booking, and manage appointment statuses
- **Staff Management**: Manage hospital staff with roles, departments, and specializations
- **Lab Results**: Order and manage lab tests with results tracking

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t hospital-management-api .
docker run -p 8000:8000 hospital-management-api
```

### Using Python

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, visit:
- **Interactive API Docs**: `http://localhost:8000/docs`
- **ReDoc Documentation**: `http://localhost:8000/redoc`
- **OpenAPI JSON**: `http://localhost:8000/openapi.json`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Patients
- `GET /api/v1/patients` - List patients with filtering and pagination
- `POST /api/v1/patients` - Register a new patient
- `GET /api/v1/patients/{id}` - Get patient by ID
- `PUT /api/v1/patients/{id}` - Update patient information

### Appointments
- `GET /api/v1/appointments` - List appointments with filtering
- `POST /api/v1/appointments` - Schedule a new appointment
- `GET /api/v1/appointments/{id}` - Get appointment by ID
- `PUT /api/v1/appointments/{id}` - Update appointment

### Staff
- `GET /api/v1/staff` - List staff members
- `POST /api/v1/staff` - Add new staff member
- `GET /api/v1/staff/{id}` - Get staff member by ID
- `PUT /api/v1/staff/{id}` - Update staff member

### Lab Results
- `GET /api/v1/lab-results` - List lab results
- `POST /api/v1/lab-results` - Create new lab test order
- `GET /api/v1/lab-results/{id}` - Get lab result by ID
- `PUT /api/v1/lab-results/{id}` - Update lab result

## Business Rules

### Patients
- Email addresses must be unique across all patients
- MRN (Medical Record Number) is auto-generated as `MRN-XXXXXX`
- Search functionality covers first name, last name, and MRN

### Appointments
- Only staff members with role "doctor" can be assigned appointments
- Appointments must be scheduled at least 1 hour in the future
- Prevents double-booking of doctors at the same time
- Includes patient and doctor names in responses

### Staff
- Email addresses must be unique across all staff members
- License numbers must be unique when provided
- Employee ID is auto-generated as `EMP-XXXXXX`
- Only doctors and lab technicians can order lab tests

### Lab Results
- Test ID is auto-generated as `LAB-XXXXXX`
- Only staff with role "doctor" or "lab_tech" can order tests
- Patient ID and ordering staff ID cannot be changed after creation
- Includes patient and ordering doctor names in responses

## Sample Data

The application starts with sample data including:
- 3 patients with realistic information
- 4 staff members (2 doctors, 1 nurse, 1 lab tech)
- 3 scheduled appointments
- 3 lab results (2 completed, 1 pending)

## Configuration

Environment variables can be set in `.env` file:
- `APP_BASE_PATH`: Base path for the application (default: empty)
- `HOST`: Server host (default: 0.0.0.0)
- `PORT`: Server port (default: 8000)

## Development

The application uses:
- **FastAPI** for the web framework
- **Pydantic** for data validation
- **In-memory storage** for simplicity (no database required)
- **Uvicorn** as the ASGI server

Data is stored in memory and will be reset when the application restarts. For production use, integrate with a persistent database.

## Pagination

List endpoints support pagination with query parameters:
- `page`: Page number (default: 1)
- `page_size`: Items per page (default: 20, max: 100)

Responses include pagination metadata:
```json
{
  "items": [...],
  "total": 50,
  "page": 1,
  "page_size": 20
}
```

## Error Handling

The API returns structured error responses:
```json
{
  "status_code": 422,
  "error_type": "validation_error",
  "message": "Invalid input",
  "details": {...}
}
```

Common HTTP status codes:
- `200` - Success
- `201` - Created
- `404` - Resource not found
- `422` - Validation error