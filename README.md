# Hospital Operations Management API

A HIPAA-compliant hospital operations management system API built with FastAPI for managing patients, appointments, medical records, and healthcare providers.

## Features

- **Patient Management**: Create, update, and search patient records with comprehensive demographic and insurance information
- **Provider Directory**: Manage healthcare providers with specialties, licensing, and availability status
- **Appointment Scheduling**: Schedule, update, and track appointments with conflict detection and provider availability
- **Medical Records**: Create and manage patient visit records with clinical documentation
- **Search & Filtering**: Advanced search and filtering capabilities across all entities
- **HIPAA Compliance**: Secure data handling with proper access controls and audit trails

## Quick Start

### Using Docker

```bash
# Build and run with Docker
docker build -t hospital-api .
docker run -p 8000:8000 hospital-api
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

## Core Entities

### Patients
- Comprehensive demographic information
- Insurance and emergency contact details
- Auto-generated Medical Record Numbers (MRN)
- Search by name, MRN, or insurance carrier

### Healthcare Providers
- Provider credentials and specialties
- License numbers and contact information
- Status tracking (active, inactive, on leave)
- Specialty-based filtering

### Appointments
- Patient-provider scheduling with conflict detection
- Multiple appointment types and status tracking
- Time slot validation and availability checking
- Date range and status filtering

### Medical Records
- Clinical visit documentation
- Vital signs, medications, and allergies tracking
- ICD-10 diagnosis coding support
- Immutable patient-provider associations

## Key Features

### Smart Scheduling
- Prevents double-booking of providers
- 15-minute time slot increments
- Only allows appointments with active providers
- Automatic conflict detection

### Data Integrity
- Auto-generated unique identifiers (MRN, appointment IDs)
- Referential integrity between patients, providers, and records
- Immutable audit fields (created_at, updated_at)
- Soft deletion for appointments (cancelled status)

### Search & Filtering
- Full-text search across names and identifiers
- Multi-parameter filtering (insurance, specialty, status)
- Date range filtering for appointments and records
- Paginated results with configurable page sizes

## Sample Data

The application includes realistic sample data:
- 4 healthcare providers across different specialties
- 4 patients with complete demographic profiles
- 3 scheduled appointments
- 2 medical records with clinical documentation

## API Endpoints

### Patient Management
- `GET /api/v1/patients` - List patients with search/filter
- `POST /api/v1/patients` - Create new patient
- `GET /api/v1/patients/{id}` - Get patient details
- `PUT /api/v1/patients/{id}` - Update patient

### Appointment Management
- `GET /api/v1/appointments` - List appointments with filters
- `POST /api/v1/appointments` - Schedule new appointment
- `GET /api/v1/appointments/{id}` - Get appointment details
- `PUT /api/v1/appointments/{id}` - Update appointment
- `DELETE /api/v1/appointments/{id}` - Cancel appointment

### Medical Records
- `GET /api/v1/medical-records` - List medical records
- `POST /api/v1/medical-records` - Create new record
- `GET /api/v1/medical-records/{id}` - Get record details
- `PUT /api/v1/medical-records/{id}` - Update record

### Provider Directory
- `GET /api/v1/providers` - List providers with filters
- `GET /api/v1/providers/{id}` - Get provider details

## Technical Architecture

- **Framework**: FastAPI with Pydantic v2 validation
- **Storage**: In-memory data store for development/testing
- **Documentation**: Auto-generated OpenAPI 3.0 specification
- **Containerization**: Production-ready Docker configuration
- **CORS**: Configured for cross-origin requests

## Development

### Project Structure
```
src/
├── __init__.py
├── main.py              # FastAPI application and routing
├── database.py          # In-memory data store
├── models.py            # Data model definitions
├── schemas.py           # Pydantic request/response models
├── routes/
│   └── api.py          # API route handlers
└── services/
    └── core.py         # Business logic and data operations
```

### Environment Configuration
Copy `.env.example` to `.env` and configure:
- `APP_BASE_PATH`: Base path for API (useful for reverse proxy setups)
- `DEBUG`: Enable debug mode for development

## Production Deployment

The application is containerized and ready for production deployment:
- Health check endpoint for load balancer monitoring
- Configurable base path for reverse proxy integration
- Static file serving for frontend applications
- CORS middleware for browser-based clients

## Compliance Notes

This system is designed with HIPAA compliance in mind:
- Secure data handling practices
- Audit trail maintenance (created_at, updated_at timestamps)
- Referential integrity between related entities
- Input validation and sanitization
- Proper error handling without data leakage