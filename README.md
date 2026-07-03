# Hospital Management System API

A HIPAA-compliant hospital management system with clinical workflows built with FastAPI.

## Features

- **Patient Management**: Create, update, and track patient records with comprehensive demographics
- **Medication Management**: Maintain medication database with dosage, contraindications, and barcodes
- **Administration Tracking**: Schedule and track medication administrations with audit trails
- **Lab Results**: Manage lab tests and results with critical value flagging
- **Audit Logging**: Complete audit trail for all system activities for compliance
- **HIPAA Compliance**: Secure handling of protected health information (PHI)

## Quick Start

### Using Docker (Recommended)

1. **Build and run the container:**
   ```bash
   docker build -t hospital-management .
   docker run -p 8000:8000 hospital-management
   ```

2. **Access the application:**
   - API Documentation: http://localhost:8000/docs
   - Health Check: http://localhost:8000/api/v1/health

### Local Development

1. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application:**
   ```bash
   python app.py
   ```

3. **Access the application:**
   - API Documentation: http://localhost:8000/docs
   - Health Check: http://localhost:8000/api/v1/health

## API Endpoints

### Patients
- `GET /api/v1/patients` - List patients with filtering and pagination
- `POST /api/v1/patients` - Create new patient
- `GET /api/v1/patients/{id}` - Get patient by ID
- `PUT /api/v1/patients/{id}` - Update patient

### Medications
- `GET /api/v1/medications` - List medications with filtering
- `POST /api/v1/medications` - Create new medication
- `GET /api/v1/medications/{id}` - Get medication by ID
- `PUT /api/v1/medications/{id}` - Update medication

### Administrations
- `GET /api/v1/administrations` - List medication administrations
- `POST /api/v1/administrations` - Schedule medication administration
- `GET /api/v1/administrations/{id}` - Get administration by ID
- `PUT /api/v1/administrations/{id}` - Update administration status

### Lab Results
- `GET /api/v1/lab-results` - List lab results with filtering
- `POST /api/v1/lab-results` - Create lab result
- `GET /api/v1/lab-results/{id}` - Get lab result by ID
- `PUT /api/v1/lab-results/{id}` - Update lab result

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs for compliance tracking

## Data Model

### Patient
- Demographics (name, DOB, MRN, contact information)
- Insurance information and emergency contacts
- Status tracking (active, discharged, transferred)

### Medication
- Drug information (name, generic name, dosage, unit)
- Safety information (contraindications, side effects)
- Barcode tracking for medication verification

### Administration
- Links patients to medications with dosage and timing
- Route of administration and clinical notes
- Status tracking (scheduled, administered, missed, cancelled)
- Audit trail with administered_by and timestamps

### Lab Result
- Test information (type, name, specimen ID)
- Results with reference ranges and units
- Status tracking (pending, completed, critical)
- Clinical notes and ordering physician

### Audit Log
- Complete activity tracking for HIPAA compliance
- User identification and IP tracking
- Resource-level change tracking with details

## Sample Data

The system includes realistic sample data for testing:
- 3 sample patients with diverse demographics
- 3 common medications (Tylenol, Lisinopril, Metformin)
- Sample administrations in various states
- Lab results including critical values

## Business Rules

- **Unique Constraints**: Patient MRN and medication barcodes must be unique
- **Referential Integrity**: Administrations and lab results must reference valid patients
- **Status Transitions**: Automatic timestamping when administration status changes
- **Audit Trail**: All PHI access and modifications are logged
- **Date Validation**: Proper date range filtering and validation

## Security & Compliance

- Input validation using Pydantic models
- Comprehensive audit logging for HIPAA compliance
- Error handling with appropriate HTTP status codes
- CORS configuration for web client integration

## Technology Stack

- **FastAPI**: Modern, fast web framework with automatic API documentation
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: For development and testing (production would use database)
- **Uvicorn**: ASGI server for production deployment
- **Docker**: Containerized deployment

## Environment Variables

Configure the application using environment variables:

- `APP_BASE_PATH`: Base path for API routes (default: "")

## Development Notes

- All data is stored in-memory for development
- UUIDs are used for all record identifiers
- ISO-8601 timestamps for all date/time fields
- Decimal precision maintained for medication dosages
- Comprehensive error handling and validation

## Deployment

The application is production-ready with:
- Docker containerization
- Health check endpoints
- Static file serving for frontend integration
- Environment-based configuration
- Comprehensive API documentation

For production deployment, integrate with a proper database and implement authentication/authorization middleware.