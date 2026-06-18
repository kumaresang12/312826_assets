# Personal Loan Portal API

API for personal loan application, processing, and management.

## Features

- Customer registration and management
- Loan application submission and tracking
- Document upload and verification
- EMI schedule generation and payment tracking
- Dashboard statistics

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

The API will be available at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t personal-loan-portal .
```

2. Run the container:
```bash
docker run -p 8000:8000 personal-loan-portal
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Customers
- `GET /api/v1/customers` - List all customers
- `POST /api/v1/customers` - Create a new customer
- `GET /api/v1/customers/{customer_id}` - Get customer by ID
- `PUT /api/v1/customers/{customer_id}` - Update customer
- `DELETE /api/v1/customers/{customer_id}` - Delete customer

### Loan Applications
- `GET /api/v1/loan-applications` - List all loan applications
- `POST /api/v1/loan-applications` - Create a new loan application
- `GET /api/v1/loan-applications/{application_id}` - Get loan application by ID
- `PUT /api/v1/loan-applications/{application_id}` - Update loan application
- `DELETE /api/v1/loan-applications/{application_id}` - Delete loan application
- `POST /api/v1/loan-applications/{application_id}/submit` - Submit for review
- `POST /api/v1/loan-applications/{application_id}/approve` - Approve application
- `POST /api/v1/loan-applications/{application_id}/reject` - Reject application

### Documents
- `GET /api/v1/documents` - List all documents
- `POST /api/v1/documents` - Upload a document
- `GET /api/v1/documents/{document_id}` - Get document by ID
- `DELETE /api/v1/documents/{document_id}` - Delete document
- `POST /api/v1/documents/{document_id}/verify` - Verify or reject document

### EMI Schedules
- `GET /api/v1/emi-schedules` - List EMI schedules
- `GET /api/v1/emi-schedules/{emi_id}` - Get EMI schedule by ID
- `POST /api/v1/emi-schedules/{emi_id}/mark-paid` - Mark EMI as paid

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Business Rules

1. Loan applications can only be edited in 'draft' status
2. Submission requires at least one identity_proof and one income_proof document
3. Status transitions: draft → submitted → under_review → approved/rejected → disbursed
4. EMI schedule is auto-generated using reducing balance method upon approval
5. Documents can only be verified when application is in 'under_review' status
6. Customer cannot be deleted if they have any non-draft loan applications

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (optional)