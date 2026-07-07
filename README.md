# ALPHA Life Healthcare API

Healthcare management system API for patient records and clinical workflow management.

## Features

- **Patient Management**: Create, update, and manage patient records with demographics, insurance, and provider assignments
- **Clinical Notes**: Document patient encounters with structured note types (progress, consultation, discharge, admission)
- **Provider Management**: Manage healthcare providers with specialties, licensing, and patient assignments
- **Dashboard Analytics**: View system statistics and recent activity
- **Advanced Filtering**: Search and filter patients, notes, and providers with multiple criteria
- **Pagination**: Efficient data retrieval with configurable page sizes

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run
docker build -t alpha-healthcare-api .
docker run -p 8000:8000 alpha-healthcare-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
# or
uvicorn src.main:app --host 0.0.0.0 --port 8000 --reload
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, visit:
- **Interactive API Docs**: http://localhost:8000/docs
- **Alternative Docs**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/api/v1/health

## API Endpoints

### Health
- `GET /api/v1/health` - Health check endpoint

### Patients
- `GET /api/v1/patients` - List patients with filtering and pagination
- `POST /api/v1/patients` - Create new patient record
- `GET /api/v1/patients/{id}` - Get patient by ID
- `PUT /api/v1/patients/{id}` - Update patient record
- `DELETE /api/v1/patients/{id}` - Delete patient (sets status to inactive)

### Clinical Notes
- `GET /api/v1/clinical-notes` - List clinical notes with filtering
- `POST /api/v1/clinical-notes` - Create new clinical note
- `GET /api/v1/clinical-notes/{id}` - Get clinical note by ID
- `PUT /api/v1/clinical-notes/{id}` - Update clinical note
- `DELETE /api/v1/clinical-notes/{id}` - Delete clinical note

### Providers
- `GET /api/v1/providers` - List healthcare providers
- `POST /api/v1/providers` - Create new provider
- `GET /api/v1/providers/{id}` - Get provider by ID
- `PUT /api/v1/providers/{id}` - Update provider
- `DELETE /api/v1/providers/{id}` - Delete provider (sets status to inactive)

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Data Model

### Patient
- Auto-generated Medical Record Number (MRN)
- Demographics (name, DOB, gender, contact info)
- Insurance information
- Primary provider assignment
- Status (active, inactive, deceased)

### Clinical Note
- Patient and provider associations
- Note types (progress, consultation, discharge, admission)
- Content, diagnosis, and treatment plan
- Audit timestamps

### Provider
- Professional information (name, specialty, license)
- Contact details and department
- Status and patient count

## Features

### Search & Filtering
- **Patients**: Search by name/MRN, filter by status and provider
- **Notes**: Filter by patient, provider, note type, and date range
- **Providers**: Search by name/specialty, filter by specialty and status

### Business Rules
- MRN auto-generation (MRN-001, MRN-002, etc.)
- Age calculation from date of birth
- Provider validation for patient assignments
- Cascade operations for data integrity
- Unique license numbers for providers

### Sample Data
The application includes realistic sample data:
- 4 healthcare providers across different specialties
- 4 patients with complete demographics
- Clinical notes demonstrating various care scenarios

## Architecture

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: For development and testing
- **Docker**: Containerized deployment
- **OpenAPI 3.0**: Auto-generated API documentation

## Configuration

Environment variables (optional):
- `APP_BASE_PATH`: Base path for URL routing (default: empty)

## Development

The application uses an in-memory data store that persists for the lifetime of the process. Data is automatically seeded on startup and provides a complete working system for development and testing.

For production deployment, consider implementing persistent storage and adding authentication/authorization middleware.