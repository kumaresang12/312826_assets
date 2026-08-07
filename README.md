# Student Onboarding System API

API for student application capture, validation, and onboarding workflow management.

## Features

- **Applications Management**: Create, update, submit, and review student applications
- **Programs Management**: Manage academic programs available for enrollment
- **Documents Management**: Upload and manage application documents
- **Dashboard Statistics**: View aggregated application statistics

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the application:
```bash
python app.py
```

3. Access the API at http://localhost:8000

### Docker

1. Build the image:
```bash
docker build -t student-onboarding-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 student-onboarding-api
```

## API Documentation

Once the application is running, access the interactive API documentation:

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Applications
- `GET /api/v1/applications` - List all applications with filters
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{id}` - Get application by ID
- `PUT /api/v1/applications/{id}` - Update application
- `DELETE /api/v1/applications/{id}` - Delete application (draft only)
- `POST /api/v1/applications/{id}/submit` - Submit application for review
- `POST /api/v1/applications/{id}/review` - Review application

### Programs
- `GET /api/v1/programs` - List available programs
- `POST /api/v1/programs` - Create a new program
- `GET /api/v1/programs/{id}` - Get program by ID
- `PUT /api/v1/programs/{id}` - Update program
- `DELETE /api/v1/programs/{id}` - Delete program

### Documents
- `GET /api/v1/documents` - List documents for an application
- `POST /api/v1/documents` - Upload a document
- `GET /api/v1/documents/{id}` - Get document by ID
- `DELETE /api/v1/documents/{id}` - Delete document

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Application Workflow

1. **DRAFT**: Initial state when application is created
2. **SUBMITTED**: After submission with all required fields
3. **PENDING_REVIEW**: Awaiting reviewer action
4. **IN_REVIEW**: Currently being reviewed
5. **APPROVED**: Application accepted
6. **REJECTED**: Application denied
7. **COMPLETED**: Enrollment process completed

## Business Rules

- Email must be unique across all applications
- National ID must be unique when provided
- Applicants must be between 16 and 120 years old
- Guardian information required for applicants under 18
- Previous institution required for transfer students
- Documents can only be deleted when application is in DRAFT status
- File uploads limited to 5MB, PDF/JPG/PNG only

## Environment Variables

- `APP_BASE_PATH`: Base path prefix for all routes (optional)