# Medical Appointment Scheduling API

REST API for patient appointment requests, staff confirmation, and doctor scheduling.

## Features

- **Patient Self-Service**: Create appointment requests with preferred dates/times
- **Staff Management**: Confirm, reject, or reschedule appointment requests
- **Doctor Scheduling**: Configure availability and time slot management
- **Analytics Dashboard**: Track appointment metrics and trends
- **Department Organization**: Organize doctors by medical departments

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t medical-appointment-api .
docker run -p 8000:8000 medical-appointment-api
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
- **Interactive API Docs**: `http://localhost:8000/docs`
- **OpenAPI Schema**: `http://localhost:8000/openapi.json`
- **Health Check**: `http://localhost:8000/api/v1/health`

## Core Endpoints

### Departments & Doctors
- `GET /api/v1/departments` - List all departments
- `GET /api/v1/doctors?department_id=...` - List doctors by department
- `GET /api/v1/doctors/{id}/availability` - Check doctor availability

### Appointment Requests
- `POST /api/v1/appointment-requests` - Create new request
- `GET /api/v1/appointment-requests` - List with filtering
- `PUT /api/v1/appointment-requests/{id}` - Update status (confirm/reject)

### Confirmed Appointments
- `GET /api/v1/appointments` - List confirmed appointments
- `DELETE /api/v1/appointments/{id}` - Cancel appointment

### Doctor Schedules
- `POST /api/v1/doctor-schedules` - Configure doctor availability
- `GET /api/v1/doctor-schedules` - List schedule configurations

### Analytics
- `GET /api/v1/analytics/dashboard` - Dashboard metrics and trends

## Business Rules

### Appointment Requests
- Must be 24+ hours in advance, maximum 60 days out
- Duplicate prevention: same patient email + doctor + date
- Status transitions: PENDING → CONFIRMED/REJECTED only
- Auto-expire after 30 days (when background jobs are implemented)

### Doctor Schedules
- One schedule per doctor per day of week
- Configurable time slots and buffer periods
- Daily appointment limits enforced

### Data Validation
- Patient information is encrypted at rest
- Reference IDs generated as APT-NNNNNN format
- Email format validation and phone number formatting

## Sample Data

The application includes realistic sample data:
- 4 medical departments (Cardiology, Dermatology, Orthopedics, Pediatrics)
- 4 doctors with different specializations
- Sample appointment requests and schedules
- Analytics data for dashboard testing

## Architecture

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: Dict-based persistence (development only)
- **Docker Ready**: Production containerization included

## Environment Variables

```env
APP_BASE_PATH=""     # Optional path prefix for deployment
DEBUG=false          # Development mode toggle
```

## Production Deployment

For production use, replace the in-memory storage with a proper database:
1. Add PostgreSQL/MySQL connection
2. Implement proper encryption for sensitive fields
3. Add authentication and authorization
4. Set up background jobs for request expiration
5. Configure logging and monitoring

## Development

The API uses an in-memory dictionary for storage, so data resets on restart. This is intentional for development and testing purposes.

For database persistence, modify `src/database.py` and `src/services/core.py` to use your preferred database solution.