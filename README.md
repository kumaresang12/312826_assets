# Student Onboarding Portal API

A FastAPI-based REST API for managing student applications, document submissions, and onboarding workflow.

## Features

- **Application Management**: Submit and track student applications with status workflow
- **Document Upload**: Handle transcript, test scores, and other required documents
- **Student Records**: Manage enrolled student information and status
- **Dashboard Analytics**: View application statistics and processing metrics
- **In-Memory Storage**: Fast development with no database dependencies

## Quick Start

### Local Development

```bash
# Clone and setup
git clone <repository>
cd student-onboarding-portal

# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build and run
docker build -t student-portal .
docker run -p 8000:8000 student-portal
```

## API Documentation

- **OpenAPI Docs**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## Key Endpoints

### Applications
- `GET /api/v1/applications` - List applications with filtering
- `POST /api/v1/applications` - Submit new application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update application
- `GET /api/v1/applications/{id}/documents` - Get application documents

### Documents
- `POST /api/v1/documents` - Upload document
- `GET /api/v1/documents/{id}` - Get document details
- `DELETE /api/v1/documents/{id}` - Delete document

### Students
- `GET /api/v1/students` - List enrolled students
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student information

### Analytics
- `GET /api/v1/dashboard/stats` - Dashboard statistics

## Application Workflow

1. **Application Submission**: Students submit applications with personal and academic information
2. **Document Upload**: Required documents (transcripts, test scores) are uploaded
3. **Review Process**: Applications move through status workflow (submitted → under_review → admitted/rejected)
4. **Student Enrollment**: Admitted applicants become enrolled students

## Status Values

### Application Status
- `submitted` - Initial application submitted
- `under_review` - Application being reviewed
- `admitted` - Application approved
- `rejected` - Application denied
- `hold` - Application on hold pending additional information

### Document Status
- `uploaded` - Document successfully uploaded
- `processing` - Document being processed/verified
- `verified` - Document verified and accepted
- `rejected` - Document rejected, resubmission required

### Enrollment Status
- `enrolled` - Student actively enrolled
- `deferred` - Enrollment deferred to future term
- `withdrawn` - Student withdrawn from program

## Sample Data

The application includes sample data for development:
- 4 sample applications in various statuses
- 2 document uploads
- 1 enrolled student record

## Environment Variables

- `APP_BASE_PATH` - Base path for API routes (optional)
- `DEBUG` - Enable debug mode (development only)
- `LOG_LEVEL` - Logging level (info, debug, warning, error)

## Architecture

- **FastAPI** - Modern Python web framework
- **Pydantic** - Data validation and serialization
- **In-Memory Store** - Dictionary-based storage for development
- **Uvicorn** - ASGI server for production deployment

## Development

The application uses an in-memory dictionary for storage, making it perfect for development and testing without database setup requirements.