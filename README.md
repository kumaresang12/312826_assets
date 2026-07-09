# Student Onboarding Platform API

A comprehensive API for managing student onboarding, document verification, and system integrations.

## Features

- **Student Management**: Create, update, and track student onboarding progress
- **Document Verification**: Upload and review student documents with approval workflow
- **Checklist Management**: Automated onboarding checklist with progress tracking
- **System Integrations**: Connect with SIS, LMS, email, library, housing, and finance systems
- **Dashboard Analytics**: Real-time statistics and reporting

## Quick Start

### Using Docker

```bash
# Build and run the container
docker build -t student-onboarding-platform .
docker run -p 8000:8000 student-onboarding-platform
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the development server
python app.py
```

### Using uvicorn directly

```bash
# Install dependencies
pip install -r requirements.txt

# Run with uvicorn
uvicorn src.main:app --host 0.0.0.0 --port 8000 --reload
```

The API will be available at:
- Main API: http://localhost:8000/api/v1
- Health Check: http://localhost:8000/api/v1/health
- OpenAPI docs: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Students
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Create new student
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student information
- `GET /api/v1/students/{id}/checklist` - Get student onboarding checklist
- `PATCH /api/v1/students/{id}/checklist/{item_id}` - Update checklist item

### Documents
- `GET /api/v1/documents` - List documents with filtering
- `POST /api/v1/documents` - Upload new document
- `GET /api/v1/documents/{id}` - Get document details
- `PUT /api/v1/documents/{id}` - Update document status/review
- `DELETE /api/v1/documents/{id}` - Delete document

### System Integrations
- `GET /api/v1/integrations` - List system integrations
- `POST /api/v1/integrations` - Create new integration
- `GET /api/v1/integrations/{id}` - Get integration details
- `PUT /api/v1/integrations/{id}` - Update integration
- `DELETE /api/v1/integrations/{id}` - Delete integration
- `POST /api/v1/integrations/{id}/sync` - Trigger integration sync

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Data Models

### Student Status Flow
1. **pending** - Initial state when student is created
2. **in_progress** - When onboarding checklist is partially completed
3. **completed** - When all required checklist items are completed
4. **blocked** - When there are issues preventing progress

### Document Review Workflow
1. **uploaded** - Document uploaded by student
2. **pending_review** - Document awaiting staff review
3. **approved** - Document approved by reviewer
4. **rejected** - Document rejected with review notes

### Integration Status
- **active** - Integration is enabled and working
- **inactive** - Integration is disabled
- **error** - Integration has connection/sync errors
- **maintenance** - Integration temporarily unavailable

## Features

### Automated Progress Tracking
- Student progress percentage calculated from checklist completion
- Automatic status updates based on checklist progress
- Real-time dashboard statistics

### Document Management
- Secure file upload handling
- Document type categorization
- Review workflow with approval/rejection
- Audit trail with timestamps

### System Integrations
- Connect with Student Information Systems (SIS)
- Learning Management System (LMS) integration
- Email system automation
- Library, housing, and finance system sync
- Configurable sync intervals and settings

### Default Onboarding Checklist
Each new student automatically receives a standard checklist:
1. Submit Application
2. Upload Transcripts
3. Submit Photo ID
4. Complete Course Registration
5. Submit Financial Aid Documents (optional)
6. Apply for Housing (optional)

## Environment Variables

Create a `.env` file based on `.env.example`:

```bash
APP_BASE_PATH=""  # Optional base path for deployment
DEBUG=false
LOG_LEVEL=info
```

## Architecture

- **FastAPI** - Modern Python web framework
- **Pydantic** - Data validation and serialization
- **In-Memory Storage** - Simple dict-based storage for development
- **RESTful API** - Standard HTTP methods and status codes
- **OpenAPI 3.0** - Automatic API documentation

## Development

The application uses in-memory storage for simplicity. Data is seeded automatically on startup with sample students, documents, and integrations.

For production deployment, consider implementing persistent storage with a database backend.

## Health Check

Monitor application health:
```bash
curl http://localhost:8000/api/v1/health
```

Response:
```json
{"status": "healthy"}