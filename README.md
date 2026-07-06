# Hospital Management System API

A FastAPI-based Hospital Management System for managing patients, appointments, and medical records.

## Features

- **Patient Management**: Create, read, update, and delete patient records with comprehensive medical information
- **Appointment Scheduling**: Schedule and manage patient appointments with providers
- **Medical Records**: Maintain detailed medical records including consultations, diagnoses, procedures, and lab results
- **Search & Filtering**: Advanced search and filtering capabilities across all entities
- **RESTful API**: Full OpenAPI 3.0 compliant REST API with automatic documentation

## Quick Start

### Prerequisites

- Python 3.11 or higher
- pip

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd hospital-management-system
   ```

2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

3. Run the application:
   ```bash
   python app.py
   ```

The API will be available at `http://localhost:8000`

### Docker

Build and run with Docker:

```bash
docker build -t hospital-management-system .
docker run -p 8000:8000 hospital-management-system
```

## API Documentation

- **Interactive API Docs**: http://localhost:8000/docs
- **ReDoc Documentation**: http://localhost:8000/redoc
- **OpenAPI Schema**: http://localhost:8000/openapi.json

## API Endpoints

### Health Check
- `GET /api/v1/health` - Health check endpoint

### Patients
- `GET /api/v1/patients` - List patients with filtering and pagination
- `POST /api/v1/patients` - Create new patient
- `GET /api/v1/patients/{id}` - Get patient by ID
- `PUT /api/v1/patients/{id}` - Update patient
- `DELETE /api/v1/patients/{id}` - Delete patient (soft delete)

### Appointments  
- `GET /api/v1/appointments` - List appointments with filtering and pagination
- `POST /api/v1/appointments` - Create new appointment
- `GET /api/v1/appointments/{id}` - Get appointment by ID
- `PUT /api/v1/appointments/{id}` - Update appointment
- `DELETE /api/v1/appointments/{id}` - Delete appointment

### Medical Records
- `GET /api/v1/medical-records` - List medical records with filtering and pagination  
- `POST /api/v1/medical-records` - Create new medical record
- `GET /api/v1/medical-records/{id}` - Get medical record by ID
- `PUT /api/v1/medical-records/{id}` - Update medical record
- `DELETE /api/v1/medical-records/{id}` - Delete medical record

## Data Model

### Patient
- Comprehensive patient demographics and contact information
- Medical Record Number (MRN) auto-generated in format `MRN-XXXXXX`
- Insurance information and emergency contacts
- Medical history and allergies tracking
- Patient status management (active/inactive/deceased)

### Appointment
- Patient appointment scheduling with date/time
- Provider and department assignment
- Appointment type classification (consultation, follow-up, procedure, etc.)
- Status tracking (scheduled, confirmed, in_progress, completed, cancelled, no_show)
- Reason and notes fields for additional context

### Medical Record
- Comprehensive medical record keeping
- Multiple record types (consultation, diagnosis, procedure, lab_result, imaging)
- Provider and department tracking
- Diagnosis and procedure codes
- Medications, lab values, and imaging results
- Follow-up scheduling and requirements

## Business Logic

- **Email Uniqueness**: Patient emails must be unique among active patients
- **MRN Generation**: Automatic Medical Record Number generation with sequential numbering
- **Soft Delete**: Patient deletion sets status to inactive and cancels future appointments
- **Data Validation**: Comprehensive input validation with detailed error messages
- **Search Functionality**: Full-text search across patient names, MRN, and phone numbers
- **Date Filtering**: Flexible date range filtering for appointments and medical records

## Sample Data

The application includes sample data that is automatically loaded on startup:
- 3 sample patients with realistic information
- 3 sample appointments scheduled for different dates
- 3 sample medical records with various record types

## Architecture

- **FastAPI Framework**: Modern, fast web framework for building APIs
- **In-Memory Storage**: Simple dict-based storage for development and testing
- **Pydantic Models**: Request/response validation and serialization
- **Modular Design**: Clean separation of routes, services, and data access
- **OpenAPI Compliant**: Full OpenAPI 3.0 specification compliance

## Development

### Project Structure
```
src/
├── __init__.py
├── main.py              # FastAPI application and startup
├── database.py          # In-memory data store
├── models.py           # Data model definitions
├── schemas.py          # Pydantic request/response models
├── routes/
│   ├── __init__.py
│   └── api.py          # API route handlers
└── services/
    ├── __init__.py
    └── core.py         # Business logic and CRUD operations
```

### Environment Variables

Copy `.env.example` to `.env` and configure as needed:
- `APP_BASE_PATH`: Base path prefix for all routes (optional)
- `API_VERSION`: API version (default: v1)
- `HOST`: Server host (default: 0.0.0.0)
- `PORT`: Server port (default: 8000)

## License

MIT License - see LICENSE file for details.