# Patient Admission & Discharge Management API

Hospital patient admission, clinical assessment, and discharge workflow management system built with FastAPI.

## Features

- **Patient Management**: Register new patients with comprehensive demographic and insurance information
- **Identity Verification**: 3-point identity verification system for patient safety
- **Admission Workflow**: Complete admission process from triage through discharge
- **Clinical Assessments**: Structured clinical assessment documentation
- **Discharge Planning**: Comprehensive discharge planning and coordination
- **Search & Filtering**: Advanced search and filtering capabilities across all entities

## API Endpoints

### Patient Management
- `GET /api/v1/patients` - List patients with search and filtering
- `POST /api/v1/patients` - Register new patient  
- `GET /api/v1/patients/{id}` - Get patient details
- `PUT /api/v1/patients/{id}` - Update patient information
- `POST /api/v1/patients/{id}/verify` - Verify patient identity

### Admission Management
- `GET /api/v1/admissions` - List admissions with filtering
- `POST /api/v1/admissions` - Create new admission
- `GET /api/v1/admissions/{id}` - Get admission details
- `PUT /api/v1/admissions/{id}` - Update admission status

### Clinical Assessments
- `GET /api/v1/assessments` - List assessments with filtering
- `POST /api/v1/assessments` - Create clinical assessment
- `GET /api/v1/assessments/{id}` - Get assessment details
- `PUT /api/v1/assessments/{id}` - Update assessment

### Discharge Planning
- `GET /api/v1/discharge-plans` - List discharge plans
- `POST /api/v1/discharge-plans` - Create discharge plan
- `GET /api/v1/discharge-plans/{id}` - Get discharge plan details
- `PUT /api/v1/discharge-plans/{id}` - Update discharge plan

## Quick Start

### Using Docker (Recommended)

1. **Build the container:**
   ```bash
   docker build -t patient-admission-api .
   ```

2. **Run the container:**
   ```bash
   docker run -p 8000:8000 patient-admission-api
   ```

3. **Access the API:**
   - API: http://localhost:8000/api/v1/
   - Documentation: http://localhost:8000/docs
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

## Configuration

Environment variables can be set in a `.env` file:

```bash
# Copy example configuration
cp .env.example .env
```

Key configuration options:
- `APP_BASE_PATH`: Base path for the application (default: "")
- `HOST`: Server host (default: "0.0.0.0")  
- `PORT`: Server port (default: 8000)

## Data Model

### Patient
- Comprehensive demographic information
- Medical Record Number (MRN) auto-generation
- Insurance and emergency contact details
- Status tracking (pending, active, discharged)

### Admission
- Links to patient records
- Triage level and chief complaint
- Ward and bed assignment
- Workflow status progression

### Clinical Assessment
- Vital signs and physical exam findings
- Allergies and current medications
- Assessment notes and care plans
- Completion tracking

### Discharge Plan
- Destination and post-discharge needs
- Medication prescriptions
- Follow-up appointments and instructions
- Approval workflow

## Sample Data

The application includes realistic sample data:
- 3 sample patients with complete profiles
- Multiple admission scenarios (urgent, semi-urgent, elective)
- Clinical assessments with vital signs and findings
- Discharge plans with medications and follow-up care

## Architecture

- **FastAPI**: Modern Python web framework with automatic OpenAPI documentation
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: Simple dict-based storage for development and testing
- **Modular Design**: Clear separation of routes, schemas, and business logic

## API Documentation

Interactive API documentation is automatically generated and available at:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Health Monitoring

Health check endpoint at `/api/v1/health` returns service status for monitoring and load balancer integration.

## Development

The codebase follows FastAPI best practices:
- **Type hints** throughout for better IDE support
- **Pydantic models** for request/response validation  
- **Dependency injection** for clean architecture
- **Comprehensive error handling** with proper HTTP status codes
- **Modular structure** for maintainability

For development, the application automatically reloads on code changes when run locally.