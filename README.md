# Hospital Patient Management System API

A comprehensive REST API for managing patients, appointments, clinicians, and medical records in a hospital environment.

## Features

- **Patient Management**: Create, read, update, and delete patient records with comprehensive demographic and contact information
- **Appointment Scheduling**: Schedule and manage appointments between patients and clinicians with conflict detection
- **Clinician Management**: Manage healthcare provider information including specializations and license numbers
- **Medical Records**: Store and manage patient medical records including allergies, medications, lab results, and clinical notes
- **Dashboard Statistics**: Real-time statistics and metrics for hospital operations
- **Business Logic**: Automated patient/appointment numbering, time conflict prevention, operating hours validation

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run the container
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

- **API Documentation**: `http://localhost:8000/docs` (Swagger UI)
- **Alternative Docs**: `http://localhost:8000/redoc` (ReDoc)
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Endpoints

### Patients
- `GET /api/v1/patients` - List patients with filtering and pagination
- `POST /api/v1/patients` - Create a new patient
- `GET /api/v1/patients/{id}` - Get patient by ID
- `PUT /api/v1/patients/{id}` - Update patient information
- `DELETE /api/v1/patients/{id}` - Delete patient (cascades to related records)

### Appointments
- `GET /api/v1/appointments` - List appointments with filtering
- `POST /api/v1/appointments` - Schedule new appointment
- `GET /api/v1/appointments/{id}` - Get appointment details
- `PUT /api/v1/appointments/{id}` - Update appointment
- `DELETE /api/v1/appointments/{id}` - Cancel appointment

### Clinicians
- `GET /api/v1/clinicians` - List clinicians by specialization/status
- `POST /api/v1/clinicians` - Add new clinician
- `GET /api/v1/clinicians/{id}` - Get clinician details
- `PUT /api/v1/clinicians/{id}` - Update clinician information
- `DELETE /api/v1/clinicians/{id}` - Remove clinician

### Medical Records
- `GET /api/v1/medical-records` - List medical records by patient/type
- `POST /api/v1/medical-records` - Create new medical record
- `GET /api/v1/medical-records/{id}` - Get medical record details
- `PUT /api/v1/medical-records/{id}` - Update medical record
- `DELETE /api/v1/medical-records/{id}` - Delete medical record

### Dashboard
- `GET /api/v1/dashboard/stats` - Get hospital operation statistics

## Data Model

### Patient
- Auto-generated patient numbers (PAT-001, PAT-002, etc.)
- Full demographic information and contact details
- Emergency contact information
- Insurance details
- Active/inactive status management

### Appointment  
- Auto-generated appointment numbers (APT-001, APT-002, etc.)
- Links patients with clinicians
- Date/time scheduling with conflict detection
- Operating hours validation (09:00-17:00)
- Status tracking (scheduled, in_progress, completed, cancelled)

### Clinician
- Auto-generated employee numbers (EMP-001, EMP-002, etc.)
- Professional information and specializations
- License number management
- Contact information
- Active/inactive status

### Medical Record
- Patient medical history tracking
- Multiple record types: allergies, medications, lab results, clinical notes
- Severity levels for medical conditions
- Clinician attribution for record creation

## Business Rules

- **Unique Constraints**: Email addresses, license numbers, patient numbers
- **Time Conflicts**: Prevents double-booking clinicians
- **Operating Hours**: Appointments restricted to 09:00-17:00
- **Future Scheduling**: Appointments must be scheduled for future dates
- **Age Validation**: Patients must be at least 1 year old
- **Cascading Deletes**: Patient deletion removes related medical records
- **Data Integrity**: Foreign key validation for patient-clinician relationships

## Configuration

Environment variables can be configured via `.env` file:

```env
APP_BASE_PATH=           # Base path for API routes
ENVIRONMENT=development  # Application environment
CORS_ORIGINS=http://localhost:3000,http://localhost:5173  # Allowed origins
```

## Sample Data

The application automatically seeds sample data on startup including:
- 3 sample clinicians across different specializations
- 3 sample patients with complete information
- 2 sample appointments
- 2 sample medical records

## Architecture

- **FastAPI**: Modern Python web framework with automatic OpenAPI documentation
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: Simple dict-based storage for development/testing
- **CORS Enabled**: Cross-origin resource sharing for frontend integration
- **Static File Serving**: Built-in support for serving React/Vue.js SPAs

## Development

The application uses an in-memory data store that persists for the lifetime of the process. Data is automatically seeded on startup and all CRUD operations are fully functional.

For production deployment, consider integrating with a persistent database like PostgreSQL or MySQL by replacing the in-memory store implementation in `src/services/core.py`.