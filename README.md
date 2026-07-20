# Identity Document Verification API

REST API for identity document submission, verification, and compliance management.

## Features

- **Document Upload**: Support for multiple document types (government ID, passport, student ID, driver's license, birth certificate, utility bill)
- **Verification Workflow**: Automated processing with manual compliance review
- **Status Tracking**: Real-time status updates for document submissions
- **Compliance Queue**: Priority-based queue for compliance officers
- **Bulk Operations**: Batch approval functionality for efficiency
- **Notifications**: User notifications for status changes
- **File Validation**: Size and format validation with quality metrics

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t identity-verification-api .
docker run -p 8000:8000 identity-verification-api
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

- **OpenAPI Docs**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Endpoints

### Identity Management
- `POST /api/v1/identity/upload` - Upload identity document
- `GET /api/v1/identity/status/{uploadId}` - Get document status
- `GET /api/v1/identity/history` - Get submission history with filtering
- `GET /api/v1/identity/submissions/{id}` - Get detailed submission info

### Compliance Management
- `POST /api/v1/compliance/verify/{uploadId}` - Manually verify document
- `GET /api/v1/compliance/queue` - Get compliance review queue
- `POST /api/v1/compliance/bulk-approve` - Bulk approve documents

### Notifications
- `GET /api/v1/notifications` - Get user notifications
- `PATCH /api/v1/notifications/{id}/mark-read` - Mark notification as read

## Document Types

- `government_id` - Government-issued identification
- `passport` - Passport document
- `student_id` - Student identification card
- `drivers_license` - Driver's license
- `birth_certificate` - Birth certificate
- `utility_bill` - Utility bill for address verification

## Status Flow

1. **pending** - Document uploaded, awaiting initial review
2. **under_review** - Document is being processed by compliance
3. **verified** - Document approved and verified
4. **rejected** - Document rejected with reason
5. **flagged** - Document flagged for special review
6. **expired** - Verified document has expired (after 2 years)

## File Requirements

- **Formats**: PDF, JPEG, PNG only
- **Size**: 100KB minimum, 10MB maximum
- **Quality**: Minimum 300 DPI recommended
- **Content**: Clear, unblurred images without glare

## Sample Data

The application includes sample submissions covering all document types and statuses for testing and demonstration purposes.

## Configuration

Environment variables can be set in `.env` file:

- `APP_BASE_PATH` - Base path for the application (default: empty)
- `DEBUG` - Enable debug mode (default: true)

## Architecture

- **FastAPI** - Modern Python web framework
- **Pydantic** - Data validation and serialization
- **In-Memory Store** - Simple dict-based storage for development
- **File Upload** - Multipart form handling with validation
- **Auto-Generated Docs** - OpenAPI/Swagger documentation

## Development

The application uses an in-memory data store that persists for the lifetime of the process. All data is reset when the server restarts. For production use, integrate with a proper database system.

Key business rules:
- Rate limiting: Maximum 5 uploads per hour per user
- Unique constraint: Only one verified document per user per document type
- Auto-escalation: Documents pending > 48 hours get urgent priority
- Expiration: Verified documents expire after 2 years