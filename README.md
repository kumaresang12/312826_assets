# Loan Platform API

A secure loan platform with customer intake, document management, and approval workflows built with FastAPI.

## Features

- **Customer Management**: Create and manage customer profiles with KYC status tracking
- **Loan Applications**: Complete loan application lifecycle from draft to approval/rejection
- **Document Management**: Upload, verify, and manage loan-related documents
- **Audit Logging**: Comprehensive audit trail for all system actions
- **Risk Scoring**: Automated risk assessment based on credit score and financial data

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run the container
docker build -t loan-platform-api .
docker run -p 8000:8000 loan-platform-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the development server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **Interactive API Docs**: http://localhost:8000/docs
- **OpenAPI Schema**: http://localhost:8000/openapi.json
- **Health Check**: http://localhost:8000/api/v1/health

## API Endpoints

### Applications
- `GET /api/v1/applications` - List loan applications with filtering
- `POST /api/v1/applications` - Create new loan application
- `GET /api/v1/applications/{id}` - Get application by ID
- `PUT /api/v1/applications/{id}` - Update application
- `POST /api/v1/applications/{id}/approve` - Approve application
- `POST /api/v1/applications/{id}/reject` - Reject application

### Customers
- `GET /api/v1/customers` - List customers with search and filtering
- `POST /api/v1/customers` - Create new customer
- `GET /api/v1/customers/{id}` - Get customer by ID
- `PUT /api/v1/customers/{id}` - Update customer

### Documents
- `GET /api/v1/documents` - List documents with filtering
- `POST /api/v1/documents` - Upload new document
- `GET /api/v1/documents/{id}` - Get document by ID
- `DELETE /api/v1/documents/{id}` - Delete document
- `POST /api/v1/documents/{id}/verify` - Verify document

### Audit Logs
- `GET /api/v1/audit-logs` - Get audit logs with filtering

## Sample Data

The application automatically seeds sample data on startup:

- **3 Sample Customers** with realistic profiles
- **3 Sample Applications** in various states (draft, under_review, approved)
- **3 Sample Documents** attached to applications
- **Audit Logs** for all created entities

## Business Logic

### Risk Scoring
Applications automatically calculate risk scores (1-100) based on:
- Credit score (300-850 range)
- Loan-to-income ratio
- Loan amount thresholds

### Application States
- `draft` - Initial state, can be modified
- `submitted` - Application submitted for review
- `under_review` - Being evaluated by underwriters
- `approved` - Loan approved
- `rejected` - Loan denied

### KYC Status
- `pending` - Customer created, awaiting verification
- `verified` - Identity and documents verified
- `rejected` - KYC verification failed

## Data Storage

This implementation uses in-memory storage for development purposes. All data is reset when the application restarts. For production use, integrate with a persistent database like PostgreSQL.

## Configuration

Environment variables can be set via `.env` file:

```bash
# Optional: Add path prefix for deployment behind reverse proxy
APP_BASE_PATH="/loan-platform"
```

## Security Features

- Input validation using Pydantic models
- SSN masking in API responses
- Comprehensive audit logging
- CORS middleware configuration
- Structured error handling

## Development

The codebase follows clean architecture principles:

- `src/schemas.py` - Pydantic models for request/response validation
- `src/routes/api.py` - FastAPI route handlers
- `src/services/core.py` - Business logic and data operations
- `src/database.py` - In-memory storage management
- `src/main.py` - FastAPI application setup

## Testing

Access the interactive API documentation at `/docs` to test all endpoints with sample data.

Example requests:

```bash
# Get all applications
curl http://localhost:8000/api/v1/applications

# Create a customer
curl -X POST http://localhost:8000/api/v1/customers \
  -H "Content-Type: application/json" \
  -d '{"first_name":"Jane","last_name":"Doe","email":"jane@example.com","phone":"+1-555-0199","date_of_birth":"1985-01-15"}'

# Approve an application
curl -X POST http://localhost:8000/api/v1/applications/{id}/approve \
  -H "Content-Type: application/json" \
  -d '{"notes":"Application meets all criteria"}'