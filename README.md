# Student Onboarding Platform API

A FastAPI-based backend service for student registration, profile management, and document verification.

## Features

- **Student Management**: Registration, profile updates, and verification status tracking
- **Document Upload**: Support for transcripts, diplomas, ID documents with virus scanning
- **Profile Pictures**: Image upload with automatic resizing to 200x200px
- **Verification Workflow**: Automated document verification and approval process
- **Search & Filtering**: Advanced search across students and documents
- **Pagination**: Efficient pagination for large datasets

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run
docker build -t student-onboarding-api .
docker run -p 8000:8000 student-onboarding-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at: http://localhost:8000

## API Documentation

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **OpenAPI Schema**: http://localhost:8000/openapi.json

## Sample Data

The application automatically seeds with sample students:

- **Alice Johnson** (Computer Science) - alice.johnson@email.com
- **Bob Smith** (Business Administration) - bob.smith@email.com  
- **Carol Davis** (Engineering) - carol.davis@email.com

## API Endpoints

### Students
- `GET /api/v1/students` - List students with filtering and pagination
- `POST /api/v1/students` - Register a new student
- `GET /api/v1/students/{id}` - Get student details
- `PUT /api/v1/students/{id}` - Update student profile
- `POST /api/v1/students/{id}/profile-picture` - Upload profile picture

### Documents
- `GET /api/v1/documents` - List documents with filtering
- `POST /api/v1/documents` - Upload documents (bulk support)
- `GET /api/v1/documents/{id}` - Get document details
- `PUT /api/v1/documents/{id}` - Update document metadata
- `DELETE /api/v1/documents/{id}` - Delete document
- `POST /api/v1/documents/{id}/verify` - Start verification process
- `POST /api/v1/documents/{id}/reject` - Reject document with reason

### Verification Requests
- `GET /api/v1/verification-requests` - List verification requests
- `GET /api/v1/verification-requests/{id}` - Get verification request details

## Business Rules

### Students
- Email addresses must be unique
- Passwords require minimum 8 characters
- Student numbers auto-generated as STU-0001, STU-0002, etc.
- Default verification status is "pending"

### Documents
- Maximum 20 files per upload batch
- Maximum 10MB per document file
- Maximum 3 resubmission attempts per document
- Supported types: transcript, diploma, id_document, other
- Automatic virus scanning (simulated)

### Profile Pictures
- Maximum 5MB file size
- Supported formats: JPEG, PNG
- Automatically resized to 200x200px (simulated)

## Data Storage

This implementation uses in-memory storage for demonstration. Data is reset when the application restarts. For production use, integrate with:

- **Database**: PostgreSQL, MySQL, or MongoDB
- **File Storage**: AWS S3, Google Cloud Storage, or Azure Blob
- **Authentication**: JWT tokens, OAuth2, or similar
- **Email Service**: SendGrid, SES, or SMTP

## Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
# Application settings
APP_BASE_PATH=""  # For deployment under subpath

# File upload limits
MAX_FILE_SIZE_MB=10
MAX_FILES_PER_UPLOAD=20

# Email configuration (future use)
SMTP_SERVER=smtp.gmail.com
SMTP_PORT=587
```

## Health Check

The service provides a health check endpoint:

```bash
curl http://localhost:8000/api/v1/health
# Response: {"status": "healthy"}
```

## Error Handling

The API returns structured error responses:

```json
{
  "status_code": 422,
  "error_type": "validation_error", 
  "message": "Invalid input",
  "details": {...}
}
```

Common HTTP status codes:
- `200` - Success
- `201` - Created
- `204` - No Content (delete operations)
- `400` - Bad Request (business logic errors)
- `404` - Not Found
- `422` - Validation Error

## Development

### Project Structure

```
src/
├── main.py              # FastAPI app and startup
├── database.py          # In-memory store management
├── models.py           # Entity collection definitions
├── schemas.py          # Pydantic request/response models
├── routes/
│   └── api.py          # API route handlers
└── services/
    └── core.py         # Business logic and CRUD operations
```

### Adding New Features

1. Define Pydantic schemas in `schemas.py`
2. Add collection keys to `models.py`
3. Implement business logic in `services/core.py`
4. Add API routes in `routes/api.py`
5. Update seed data as needed

## Production Deployment

For production use, consider:

- Replace in-memory storage with persistent database
- Add authentication and authorization
- Implement actual file upload to cloud storage
- Add logging and monitoring
- Use environment-specific configuration
- Set up CI/CD pipeline
- Add comprehensive testing