# Loan Application Management API

A FastAPI-based loan application management system that handles borrower registration, loan applications, document management, and loan officer case management.

## Features

- **Borrower Management**: Registration, profile updates, and search
- **Loan Applications**: Multi-type loan support (personal, auto, HELOC, student, business)
- **Document Management**: File upload, verification, and storage
- **Loan Officer Management**: Officer profiles, case assignment, and workload tracking
- **Status Tracking**: Application lifecycle management with automated workflows

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t loan-management-api .
docker run -p 8000:8000 loan-management-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

### Using uvicorn directly

```bash
uvicorn src.main:app --host 0.0.0.0 --port 8000 --reload
```

## API Documentation

Once running, visit:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/api/v1/health

## API Endpoints

### Borrowers
- `GET /api/v1/borrowers` - List borrowers with search and filtering
- `POST /api/v1/borrowers` - Create new borrower
- `GET /api/v1/borrowers/{id}` - Get borrower details
- `PUT /api/v1/borrowers/{id}` - Update borrower

### Applications
- `GET /api/v1/applications` - List applications with filtering and sorting
- `POST /api/v1/applications` - Create new application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update application
- `PATCH /api/v1/applications/{id}/status` - Update application status

### Documents
- `GET /api/v1/documents` - List documents with filtering
- `POST /api/v1/documents` - Upload document
- `GET /api/v1/documents/{id}` - Get document details
- `DELETE /api/v1/documents/{id}` - Delete document
- `PATCH /api/v1/documents/{id}/verify` - Verify/reject document

### Loan Officers
- `GET /api/v1/loan-officers` - List loan officers
- `POST /api/v1/loan-officers` - Create loan officer
- `GET /api/v1/loan-officers/{id}` - Get officer details
- `PUT /api/v1/loan-officers/{id}` - Update officer

## Data Models

### Loan Types
- **Personal**: $1K-$50K, general purpose loans
- **Auto**: $5K-$100K, vehicle financing
- **HELOC**: $10K-$500K, home equity lines of credit
- **Student**: $1K-$200K, education financing
- **Business**: $10K-$500K, commercial loans

### Application Statuses
- `draft` → `submitted` → `under_review` → `approved`/`rejected` → `funded`

### Document Types
- `income_verification` - Pay stubs, W-2s
- `bank_statement` - Account statements
- `tax_return` - Tax documents
- `employment_letter` - Employment verification
- `identity` - Driver's license, passport
- `other` - Additional supporting documents

## Business Rules

### Auto-Assignment
When an application status changes to "submitted", it's automatically assigned to the least loaded loan officer with appropriate tier level and loan amount authority.

### Officer Tiers
- **Tier 1**: Up to $50K loans
- **Tier 2**: Up to $100K loans  
- **Tier 3**: Up to $250K loans
- **Tier 4**: Unlimited loan amounts

### File Validation
- **Accepted formats**: PDF, JPG, PNG
- **Maximum size**: 10MB
- **Security**: File type validation and virus scanning

## Environment Variables

```bash
# Optional: Base path for deployment behind reverse proxy
APP_BASE_PATH="/loan-api"

# Development mode
DEBUG=true
```

## Sample Data

The application includes realistic sample data:
- 3 borrowers with different employment statuses
- 3 loan officers with varying tier levels and specializations
- 3 applications in different stages (draft, submitted, under review)

## Architecture

- **FastAPI**: Web framework with automatic OpenAPI documentation
- **Pydantic**: Data validation and serialization
- **In-memory storage**: Development-ready data persistence
- **Docker**: Containerized deployment
- **CORS enabled**: Frontend integration support

## Production Considerations

This implementation uses in-memory storage for simplicity. For production use, consider:

- Database integration (PostgreSQL, MySQL)
- File storage service (AWS S3, Google Cloud Storage)
- Authentication and authorization
- Rate limiting and security headers
- Logging and monitoring
- SSL/TLS termination
- Environment-specific configuration