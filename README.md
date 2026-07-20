# Hospital Management System API

A FastAPI-based hospital management system for managing patients, medications, and vital signs.

## Features

- **Patient Management**: Create, read, update patient records with automatic MRN generation
- **Medication Catalog**: Manage medication database with NDC tracking and therapeutic classifications
- **Vital Signs Tracking**: Record and monitor patient vital signs over time
- **Search & Filtering**: Advanced filtering and search capabilities across all entities
- **In-Memory Storage**: Fast, lightweight storage using in-memory dictionaries

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t hospital-api .
docker run -p 8000:8000 hospital-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, visit:
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/api/v1/health`

## Data Models

### Patient
- Auto-generated MRN (Medical Record Number)
- Personal information and contact details
- Insurance information
- Room assignment and admission status
- Emergency contact information

### Medication
- NDC (National Drug Code) tracking
- Dosage form and strength information
- Therapeutic classification
- Controlled substance flagging
- Drug interactions and warnings

### Vital Signs
- Patient association
- Vital sign types: blood pressure, heart rate, temperature, respiratory rate, oxygen saturation
- Timestamp tracking with recorded_at field
- Notes and recorded_by tracking

## API Endpoints

### Patients
- `GET /api/v1/patients` - List patients with filtering and pagination
- `POST /api/v1/patients` - Create new patient
- `GET /api/v1/patients/{id}` - Get patient by ID
- `PUT /api/v1/patients/{id}` - Update patient

### Medications
- `GET /api/v1/medications` - List medications with filtering and pagination
- `POST /api/v1/medications` - Create new medication
- `GET /api/v1/medications/{id}` - Get medication by ID
- `PUT /api/v1/medications/{id}` - Update medication

### Vital Signs
- `GET /api/v1/vital-signs` - List vital signs with filtering and pagination
- `POST /api/v1/vital-signs` - Record new vital sign
- `GET /api/v1/vital-signs/{id}` - Get vital sign by ID
- `PUT /api/v1/vital-signs/{id}` - Update vital sign
- `DELETE /api/v1/vital-signs/{id}` - Delete vital sign

## Filtering & Search

### Patients
- Search by name or MRN
- Filter by admission status (active, discharged, admitted)
- Filter by room number
- Sort by name, MRN, or admission date

### Medications
- Search by name or NDC
- Filter by dosage form (tablet, capsule, liquid, injection, topical)
- Filter by therapeutic class
- Sort by name, NDC, or strength

### Vital Signs
- Filter by patient ID
- Filter by vital sign type
- Filter by date range
- Sort by recorded date or type

## Business Rules

- Patient email addresses must be unique
- Patient MRN is auto-generated and immutable
- Medication NDC must be unique and immutable
- Vital signs must reference existing patients
- All searches are case-insensitive
- Pagination supports 1-100 items per page

## Sample Data

The application automatically seeds with sample data:
- 3 sample patients with different admission statuses
- 4 sample medications including controlled substances
- 5 sample vital sign readings

## Environment Variables

- `APP_BASE_PATH`: Base path for reverse proxy deployments
- `DEBUG`: Enable debug mode (default: False)
- `LOG_LEVEL`: Logging level (default: INFO)

## Architecture

- **FastAPI**: Modern, fast web framework
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: No database dependencies
- **Docker Ready**: Production-ready containerization
- **Static File Serving**: Supports React SPA frontends

## Development

The codebase follows clean architecture principles:
- `src/main.py`: FastAPI application and static file serving
- `src/routes/api.py`: API route handlers
- `src/schemas.py`: Pydantic models for request/response validation
- `src/services/core.py`: Business logic and data operations
- `src/database.py`: In-memory storage management

## License

MIT License - see LICENSE file for details