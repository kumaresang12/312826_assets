# Hospital Management API

A comprehensive hospital management system built with FastAPI, providing patient registration, doctor management, and appointment scheduling capabilities.

## Features

- **Patient Management**: Register, update, and manage patient records with comprehensive medical information
- **Doctor Management**: Manage doctor profiles, specializations, and availability
- **Appointment Scheduling**: Book, reschedule, and manage appointments with conflict detection
- **Search & Filtering**: Advanced search capabilities across all entities
- **Status Management**: Track patient, doctor, and appointment statuses

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run the application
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

The API will be available at `http://localhost:8000`

## API Documentation

- **Interactive API Docs**: `http://localhost:8000/docs`
- **OpenAPI Specification**: `http://localhost:8000/openapi.json`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Endpoints

### Patients
- `GET /api/v1/patients` - List patients with search and filtering
- `POST /api/v1/patients` - Create new patient
- `GET /api/v1/patients/{id}` - Get patient by ID
- `PUT /api/v1/patients/{id}` - Update patient
- `DELETE /api/v1/patients/{id}` - Soft delete patient (set inactive)

### Doctors
- `GET /api/v1/doctors` - List doctors with search and filtering
- `POST /api/v1/doctors` - Create new doctor
- `GET /api/v1/doctors/{id}` - Get doctor by ID  
- `PUT /api/v1/doctors/{id}` - Update doctor
- `DELETE /api/v1/doctors/{id}` - Soft delete doctor (set inactive)

### Appointments
- `GET /api/v1/appointments` - List appointments with filtering
- `POST /api/v1/appointments` - Create new appointment
- `GET /api/v1/appointments/{id}` - Get appointment by ID
- `PUT /api/v1/appointments/{id}` - Update appointment
- `DELETE /api/v1/appointments/{id}` - Delete appointment

## Data Models

### Patient
- Personal information (name, email, phone, date of birth)
- Address and emergency contact details
- Insurance information
- Status (active/inactive)

### Doctor
- Personal and contact information
- Medical specialization and license number
- Experience and consultation fees
- Status (active/inactive)

### Appointment
- Patient and doctor references
- Date/time and duration
- Appointment type (consultation, follow_up, procedure, emergency)
- Status (scheduled, completed, cancelled, no_show)
- Notes

## Business Rules

- **Email Uniqueness**: Patient and doctor emails must be unique
- **License Uniqueness**: Doctor license numbers must be unique
- **Scheduling Conflicts**: Prevents overlapping appointments for the same doctor
- **Reference Validation**: Appointments must reference valid patients and doctors
- **Soft Deletion**: Patients and doctors are soft deleted (status = inactive)

## Sample Data

The application includes sample data for testing:
- 3 sample patients with different profiles
- 3 sample doctors with various specializations
- 3 sample appointments scheduled for the next day

## Environment Variables

- `APP_BASE_PATH`: Base path for the API (default: "")
- `API_TITLE`: API title (default: "Hospital Management API")
- `API_VERSION`: API version (default: "1.0.0")

## Architecture

- **FastAPI**: Modern Python web framework with automatic OpenAPI generation
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: Simple dict-based storage for development/testing
- **Modular Design**: Separated routes, services, and data models

## Development

The application follows a clean architecture pattern:
- `src/routes/api.py`: HTTP route handlers
- `src/services/core.py`: Business logic and data operations
- `src/schemas.py`: Pydantic models for request/response validation
- `src/database.py`: In-memory data store management

## Testing

Access the interactive API documentation at `http://localhost:8000/docs` to test all endpoints with sample data.