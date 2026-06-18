# Personal Loan Management Platform API

REST API for personal loan application, underwriting, and disbursement workflows.

## Features

- Loan application submission and management
- Identity and credit verification workflow
- Underwriting decision processing
- Loan offer generation and acceptance
- Fund disbursement management
- Document upload and management
- Underwriting notes tracking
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

The API will be available at http://localhost:8000

### Docker

Build and run with Docker:
```bash
docker build -t loan-platform .
docker run -p 8000:8000 loan-platform
```

## API Documentation

Once running, access the interactive API documentation:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Applications
- `GET /api/v1/applications` - List all applications
- `POST /api/v1/applications` - Create new application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update application
- `DELETE /api/v1/applications/{id}` - Delete application

### Application Workflow
- `POST /api/v1/applications/{id}/verify` - Run verification
- `POST /api/v1/applications/{id}/decision` - Submit underwriting decision
- `POST /api/v1/applications/{id}/offer` - Create loan offer
- `POST /api/v1/applications/{id}/offer/accept` - Accept offer
- `POST /api/v1/applications/{id}/disburse` - Initiate disbursement

### Documents
- `GET /api/v1/documents` - List documents
- `POST /api/v1/documents` - Upload document
- `GET /api/v1/documents/{id}` - Get document
- `DELETE /api/v1/documents/{id}` - Delete document

### Underwriting Notes
- `GET /api/v1/underwriting-notes` - List notes
- `POST /api/v1/underwriting-notes` - Create note

### Dashboard
- `GET /api/v1/dashboard/stats` - Get statistics

### Health Check
- `GET /api/v1/health` - Service health status

## Loan Application Workflow

1. **Submit Application** - Create new loan application
2. **Verify** - Run identity and credit verification
3. **Decision** - Underwriter approves or declines
4. **Offer** - Generate loan offer for approved applications
5. **Accept** - Applicant accepts the offer
6. **Disburse** - Funds are disbursed to applicant

## Environment Variables

- `APP_BASE_PATH` - Optional base path for reverse proxy deployments