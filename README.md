# Loan Management System API

API for customer management, loan workflow, and document management.

## Features

- **Customer Management**: Create, update, delete customers with KYC verification
- **Loan Applications**: Full loan workflow from draft to disbursement
- **Document Management**: Upload and verify customer documents
- **Dashboard**: Real-time statistics and metrics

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

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t loan-management-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 loan-management-api
```

## API Documentation

Once running, access:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Customers
- `GET /api/v1/customers` - List all customers with filtering and pagination
- `POST /api/v1/customers` - Create a new customer
- `GET /api/v1/customers/{id}` - Get customer details
- `PUT /api/v1/customers/{id}` - Update customer profile
- `DELETE /api/v1/customers/{id}` - Soft delete a customer
- `POST /api/v1/customers/{id}/kyc` - Initiate KYC verification
- `PUT /api/v1/customers/{id}/kyc` - Update KYC status

### Loan Applications
- `GET /api/v1/loan-applications` - List all loan applications
- `POST /api/v1/loan-applications` - Create a new loan application
- `GET /api/v1/loan-applications/{id}` - Get loan application details
- `PUT /api/v1/loan-applications/{id}` - Update loan application
- `DELETE /api/v1/loan-applications/{id}` - Delete loan application (DRAFT only)
- `POST /api/v1/loan-applications/{id}/submit` - Submit for review
- `POST /api/v1/loan-applications/{id}/approve` - Approve application
- `POST /api/v1/loan-applications/{id}/reject` - Reject application

### Documents
- `GET /api/v1/documents` - List all documents
- `POST /api/v1/documents` - Upload a new document
- `GET /api/v1/documents/{id}` - Get document details
- `DELETE /api/v1/documents/{id}` - Delete document (PENDING only)
- `POST /api/v1/documents/{id}/verify` - Verify or reject document

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Business Rules

### KYC Status Transitions
- PENDING → IN_PROGRESS
- IN_PROGRESS → VERIFIED / REJECTED

### Loan Application Status Transitions
- DRAFT → SUBMITTED → UNDER_REVIEW → RISK_ASSESSMENT → APPROVED / REJECTED
- APPROVED → DISBURSED → ACTIVE → CLOSED / DEFAULT

### Constraints
- Customer email must be unique
- Customer must have VERIFIED KYC to create loan application
- Loan application can only be edited/deleted in DRAFT status
- Document can only be deleted when verification status is PENDING