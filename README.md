# Hospital Patient Management System API

A FastAPI-based hospital management system for managing patients, appointments, and medical records.

## Features

- **Patient Management**: Create, read, update, and delete patient records with unique Medical Record Numbers (MRN)
- **Provider Management**: Manage healthcare providers with specialties and licensing information
- **Appointment Scheduling**: Schedule and manage patient appointments with conflict detection
- **Medical Records**: Maintain comprehensive medical records with various record types
- **Search & Filtering**: Advanced search and filtering capabilities across all entities
- **Pagination**: Efficient pagination for large datasets

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t hospital-management .
docker run -p 8000:8000 hospital-management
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
- **ReDoc Documentation**: `http://localhost:8000/redoc`
- **OpenAPI Schema**: `http://localhost:8000/openapi.json`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Patients
- `GET /api/v1/patients` - List patients with filtering and pagination
- `POST /api/v1/patients` - Create new patient
- `GET /api/v1/patients/{id}` - Get patient by ID
- `PUT /api/v1/patients/{id}` - Update patient
- `DELETE /api/v1/patients/{id}` - Delete patient (soft delete)

### Providers
- `GET /api/v1/providers` - List healthcare providers

### Appointments
- `GET /api/v1/appointments` - List appointments with filtering
- `POST /api/v1/appointments` - Schedule new appointment
- `GET /api/v1/appointments/{id}` - Get appointment details
- `PUT /api/v1/appointments/{id}` - Update appointment
- `DELETE /api/v1/appointments/{id}` - Cancel appointment

### Medical Records
- `GET /api/v1/medical-records` - List medical records
- `POST /api/v1/medical-records` - Create medical record
- `GET /api/v1/medical-records/{id}` - Get medical record
- `PUT /api/v1/medical-records/{id}` - Update medical record
- `DELETE /api/v1/medical-records/{id}` - Delete medical record

## Data Models

### Patient
- Comprehensive patient demographics and contact information
- Unique MRN generation
- Emergency contact details
- Allergy information
- Status tracking (active, inactive, deceased)

### Appointment
- Patient and provider associations
- Date and time scheduling with conflict detection
- Multiple appointment types (consultation, follow_up, procedure, emergency)
- Status workflow management
- Duration tracking

### Medical Record
- Structured medical data by record type
- Support for various record types (SOAP notes, vital signs, lab results, medications, procedures)
- Provider associations
- Flexible JSON content storage

### Provider
- Healthcare provider information
- Specialty and licensing data
- Status management

## Business Rules

- **Unique Constraints**: Patient emails and provider license numbers must be unique
- **MRN Generation**: Auto-generated sequential Medical Record Numbers (format: MRN-XXXXXX)
- **Appointment Conflicts**: Prevents double-booking of providers
- **Soft Delete**: Patient deletion sets status to inactive and cancels future appointments
- **Cascading Updates**: Related data is updated when parent records change

## Sample Data

The application includes sample data for testing:
- 4 healthcare providers across different specialties
- 3 sample patients with complete demographics
- Sample appointments and medical records

## Configuration

Environment variables can be set in `.env` file:

- `APP_BASE_PATH`: Base path for the API (default: "")
- `DEBUG`: Enable debug mode (default: false)
- `LOG_LEVEL`: Logging level (default: info)

## Architecture

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: Dictionary-based data persistence
- **RESTful Design**: Standard HTTP methods and status codes
- **OpenAPI**: Comprehensive API documentation

## Development

The application uses an in-memory data store for simplicity. All data is lost when the application restarts. For production use, integrate with a persistent database system.

### Project Structure

```
src/
├── __init__.py          # Package initialization
├── database.py          # In-memory store management
├── models.py           # Data model definitions
├── schemas.py          # Pydantic request/response models
├── main.py            # FastAPI application setup
├── routes/
│   ├── __init__.py
│   └── api.py         # API route handlers
└── services/
    ├── __init__.py
    └── core.py        # Business logic and data operations