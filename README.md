# Healthcare EHR API

HIPAA-compliant electronic health records system with patient management, encounters, and medical orders.

## Features

- **Patient Management** - Create, update, and manage patient records with demographics and insurance information
- **Encounter Tracking** - Schedule and manage patient encounters (inpatient, outpatient, emergency, telehealth)
- **Medical Orders** - Create and track lab orders, imaging studies, medications, and procedures
- **HIPAA Compliance** - Secure data handling and access controls
- **RESTful API** - Full OpenAPI 3.0 specification with automatic documentation

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run the container
docker build -t healthcare-ehr-api .
docker run -p 8000:8000 healthcare-ehr-api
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
- **OpenAPI Spec**: `http://localhost:8000/openapi.json`
- **Health Check**: `http://localhost:8000/api/v1/health`

## Core Entities

### Patient
- Demographics (name, DOB, gender, contact info)
- Medical Record Number (MRN) - auto-generated if not provided
- Insurance information
- Emergency contacts
- Status tracking (active/inactive/deceased)

### Encounter
- Patient visits and appointments
- Type classification (inpatient, outpatient, emergency, telehealth)
- Provider and department assignment
- Encounter number - auto-generated
- Chief complaint and clinical notes

### Order
- Medical orders (lab, imaging, medication, procedure)
- Priority levels (routine, urgent, stat)
- Order number - auto-generated
- Provider instructions and status tracking

## Business Rules

- **MRN Uniqueness**: Each patient must have a unique Medical Record Number
- **Status Transitions**: Patients cannot be revived from deceased status
- **Date Validation**: Encounter dates cannot be more than 1 year in past/future
- **Priority Escalation**: Order priority can only increase (routine → urgent → stat)
- **Referential Integrity**: Encounters must reference valid patients; Orders must reference valid patients and encounters

## Sample Data

The application includes sample data with:
- 3 patients with realistic demographics
- 3 encounters covering different types and statuses
- 4 medical orders with varying priorities and types

## Data Storage

This implementation uses in-memory storage for development and demonstration. In production, replace with a HIPAA-compliant database solution with proper encryption, audit logging, and access controls.

## Security Considerations

- Implement authentication and authorization
- Enable audit logging for all data access
- Use HTTPS in production
- Follow HIPAA security requirements
- Implement data encryption at rest and in transit

## Configuration

Set environment variables in `.env` file:

```env
APP_BASE_PATH=""      # URL path prefix (for deployment behind reverse proxy)
DEBUG=false           # Development mode
LOG_LEVEL=info        # Logging level
```

## Development

### Project Structure

```
src/
├── main.py           # FastAPI application and middleware
├── schemas.py        # Pydantic models for request/response validation  
├── database.py       # In-memory data store
├── models.py         # Data model definitions
├── routes/
│   └── api.py        # API route handlers
└── services/
    └── core.py       # Business logic and CRUD operations
```

### Adding New Features

1. Define Pydantic schemas in `schemas.py`
2. Add business logic functions to `services/core.py`
3. Create API routes in `routes/api.py`
4. Update the OpenAPI specification as needed

## License

This is a demonstration application. Ensure compliance with healthcare regulations and licensing requirements before production use.