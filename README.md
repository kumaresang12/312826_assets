# Personal Loan Customer Portal API

API for customer loan applications, status tracking, documents, EMI schedules, and payment history.

## Features

- **Loan Applications**: Create, update, submit, and withdraw loan applications
- **Document Management**: Upload, view, replace, and delete documents
- **Credit Check**: View credit check results after application submission
- **Loans**: View active loans, EMI schedules, and foreclosure quotes
- **Payments**: View payment history, download receipts and statements

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t loan-portal .

# Run the container
docker run -p 8000:8000 loan-portal
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Applications
- `GET /api/v1/applications` - List all applications
- `POST /api/v1/applications` - Create new application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update application (draft only)
- `POST /api/v1/applications/{id}/submit` - Submit application
- `POST /api/v1/applications/{id}/withdraw` - Withdraw application
- `GET /api/v1/applications/{id}/credit-check` - Get credit check result

### Documents
- `GET /api/v1/documents?application_id={id}` - List documents
- `POST /api/v1/documents` - Upload document
- `GET /api/v1/documents/{id}` - Get document details
- `PUT /api/v1/documents/{id}` - Replace document
- `DELETE /api/v1/documents/{id}` - Delete document

### Loans
- `GET /api/v1/loans` - List all loans
- `GET /api/v1/loans/{id}` - Get loan details
- `GET /api/v1/loans/{id}/emi-schedule` - Get EMI schedule
- `GET /api/v1/loans/{id}/foreclosure` - Get foreclosure quote
- `GET /api/v1/loans/{id}/statement` - Download statement

### Payments
- `GET /api/v1/payments?loan_id={id}` - List payment history
- `GET /api/v1/payments/{id}/receipt` - Download receipt

### Health
- `GET /api/v1/health` - Health check endpoint

## Loan Application Workflow

1. **Create Draft**: Create an application with basic details
2. **Complete Application**: Update all required fields to reach 100% completion
3. **Upload Documents**: Upload required documents (PAN, Aadhaar, salary slips, etc.)
4. **Submit**: Submit the completed application for processing
5. **Credit Check**: System performs automated credit check
6. **Decision**: Application is auto-approved, referred for manual review, or rejected
7. **Disbursement**: If approved, loan is created and EMI schedule is generated

## Sample Data

The API comes pre-populated with sample data including:
- 4 loan applications in various statuses (approved, draft, rejected, submitted)
- 1 active loan with EMI schedule and payment history
- Sample documents and credit check results