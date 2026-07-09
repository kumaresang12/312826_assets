# Customer Onboarding API

Complete customer onboarding flow with registration, verification, and document validation built with FastAPI.

## Features

- **Customer Registration**: Register new customers with personal information
- **OTP Verification**: SMS and email OTP verification for mobile and email validation  
- **Document Upload**: Upload and validate identity documents (National ID, Passport, Driving License)
- **Status Tracking**: Track customer verification status through the onboarding process
- **Audit Logging**: Complete verification event logging for compliance
- **RESTful API**: Full OpenAPI 3.0 compliant REST API

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run
docker build -t customer-onboarding-api .
docker run -p 8000:8000 customer-onboarding-api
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

- **OpenAPI Docs**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **OpenAPI JSON**: http://localhost:8000/openapi.json

## Core Endpoints

### Customer Management
- `GET /api/v1/customers` - List customers with filtering and pagination
- `POST /api/v1/customers` - Register new customer
- `GET /api/v1/customers/{id}` - Get customer details
- `PUT /api/v1/customers/{id}` - Update customer information

### Verification
- `POST /api/v1/customers/{id}/verify-otp` - Verify OTP code
- `POST /api/v1/customers/{id}/resend-otp` - Resend OTP

### Document Management  
- `GET /api/v1/documents` - List documents with filtering
- `POST /api/v1/documents` - Upload document (multipart/form-data)
- `GET /api/v1/documents/{id}` - Get document details
- `PUT /api/v1/documents/{id}` - Update document status
- `DELETE /api/v1/documents/{id}` - Delete document

### Audit Trail
- `GET /api/v1/verification-logs` - List verification events

### Health Check
- `GET /api/v1/health` - Service health status

## Data Models

### Customer Statuses
- `pending` - Initial registration, awaiting verification
- `verified` - Successfully completed onboarding
- `rejected` - Failed verification process

### Document Types
- `national_id` - National identity card
- `passport` - Passport document
- `driving_license` - Driver's license

### Document Statuses
- `pending` - Uploaded, awaiting processing
- `processing` - Under review/OCR processing
- `verified` - Successfully validated
- `rejected` - Failed validation

### Verification Events
- `otp_sent` - OTP code sent to customer
- `otp_verified` - OTP successfully verified
- `document_uploaded` - Document uploaded
- `document_verified` - Document validated
- `profile_completed` - Full onboarding completed

## Sample Data

The application seeds with sample customers and documents for testing:

- **Alice Johnson** - Verified customer with national ID
- **Bob Smith** - Verified customer with passport  
- **Carol Brown** - Pending customer
- **David Wilson** - Pending customer

## Architecture

- **FastAPI** - Modern Python web framework
- **Pydantic** - Data validation and serialization
- **In-Memory Storage** - Dict-based storage for development
- **UUID** - Primary keys for all entities
- **ISO-8601** - Timestamp format
- **OpenAPI 3.0** - API specification compliance

## Development

### Project Structure
```
src/
├── __init__.py
├── main.py           # FastAPI application
├── schemas.py        # Pydantic models
├── routes/
│   └── api.py        # API route handlers
└── services/
    └── core.py       # Business logic
```

### Key Features
- **Input Validation** - Automatic request/response validation
- **Error Handling** - Structured error responses
- **CORS Support** - Cross-origin requests enabled
- **Static Files** - React SPA support
- **Pagination** - Consistent pagination across list endpoints
- **Filtering** - Multi-parameter filtering support
- **Audit Trail** - Complete event logging

## Configuration

Environment variables (optional):
- `APP_BASE_PATH` - API base path prefix
- See `.env.example` for full configuration options

## Testing

Access the interactive API docs at `/docs` to test all endpoints with sample data.

## Production Notes

This implementation uses in-memory storage for development. For production:
- Replace with persistent database (PostgreSQL, MongoDB)
- Add authentication/authorization
- Implement actual OTP delivery (SMS/Email services)
- Add file storage (AWS S3, Google Cloud Storage)
- Enable real OCR processing
- Add rate limiting and monitoring