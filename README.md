# Personal Loan Application API

API for personal loan application management system with customers, applications, documents, and audit logging.

## Features

- **Customer Management**: Create, update, and list customers with email verification tracking
- **Loan Applications**: Full lifecycle management (draft, submit, review, approve/reject)
- **Document Management**: Upload and manage supporting documents with file validation
- **Dashboard Statistics**: Real-time metrics on application status and loan amounts
- **Audit Logging**: Complete audit trail for all application activities

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t loan-api .

# Run the container
docker run -p 8000:8000 loan-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Customers
- `GET /api/v1/customers` - List customers (with search and pagination)
- `POST /api/v1/customers` - Create a new customer
- `GET /api/v1/customers/{id}` - Get customer details
- `PUT /api/v1/customers/{id}` - Update customer information

### Applications
- `GET /api/v1/applications` - List applications (with filters and pagination)
- `POST /api/v1/applications` - Create a new loan application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update draft application
- `DELETE /api/v1/applications/{id}` - Delete draft application
- `POST /api/v1/applications/{id}/submit` - Submit application for review
- `POST /api/v1/applications/{id}/approve` - Approve application
- `POST /api/v1/applications/{id}/reject` - Reject application

### Documents
- `GET /api/v1/documents` - List documents for an application
- `POST /api/v1/documents` - Upload a document
- `GET /api/v1/documents/{id}` - Get document metadata
- `GET /api/v1/documents/{id}/download` - Download document file
- `DELETE /api/v1/documents/{id}` - Delete document

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs (with filters)

## Application Status Flow

```
DRAFT → SUBMITTED → UNDER_REVIEW → APPROVED → FUNDED
                              ↘ REJECTED
```

## Document Types

- `PROOF_OF_INCOME` - Pay stubs, W2 forms
- `TAX_RETURNS` - Federal/state tax returns
- `BANK_STATEMENTS` - Bank account statements
- `GOVERNMENT_ID` - Driver's license, passport
- `PROOF_OF_RESIDENCE` - Utility bills, lease agreements
- `EMPLOYMENT_VERIFICATION` - Employment letters

## Required Documents for Submission

To submit an application, the following documents must be uploaded with `CLEAN` scan status:
- PROOF_OF_INCOME
- GOVERNMENT_ID
- BANK_STATEMENTS

## File Upload Limits

- Maximum file size: 10MB per file
- Maximum total size per application: 100MB
- Allowed file types: PDF, JPG, PNG

## Loan Parameters

- **Amount Range**: $1,000 - $100,000
- **Term Options**: 12, 24, 36, 48, or 60 months
- **Annual Income Range**: $20,000 - $1,000,000

## Sample Data

The API starts with sample data including:
- 3 customers
- 4 loan applications (various statuses)
- Multiple documents
- Audit log entries

## API Documentation

When running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`