# Personal Loan Management Platform API

REST API for personal loan application, underwriting, and disbursement workflows.

## Features

- Loan application submission and management
- KYC verification and credit check simulation
- Underwriting decision workflow
- Loan offer generation and acceptance
- Disbursement initiation and tracking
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
docker build -t loan-platform .
```

2. Run the container:
```bash
docker run -p 8000:8000 loan-platform
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Applications
- `GET /api/v1/applications` - List applications with filters
- `POST /api/v1/applications` - Create new application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update application
- `DELETE /api/v1/applications/{id}` - Delete draft application
- `POST /api/v1/applications/{id}/submit` - Submit for review
- `POST /api/v1/applications/{id}/verify` - Run verification
- `POST /api/v1/applications/{id}/decision` - Make approval decision

### Documents
- `GET /api/v1/applications/{id}/documents` - List documents
- `POST /api/v1/applications/{id}/documents` - Upload document
- `DELETE /api/v1/documents/{id}` - Delete document

### Offers
- `GET /api/v1/offers` - List offers
- `POST /api/v1/offers` - Create offer
- `GET /api/v1/offers/{id}` - Get offer details
- `POST /api/v1/offers/{id}/accept` - Accept offer
- `POST /api/v1/offers/{id}/decline` - Decline offer

### Disbursements
- `GET /api/v1/disbursements` - List disbursements
- `POST /api/v1/disbursements` - Create disbursement
- `GET /api/v1/disbursements/{id}` - Get disbursement details

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Application Workflow

1. **Create Application** - Submit personal, employment, and loan details
2. **Upload Documents** - Attach required documents (pay stubs, ID, etc.)
3. **Submit Application** - Move from draft to submitted status
4. **Verify Application** - Run KYC and credit check
5. **Make Decision** - Approve or decline the application
6. **Create Offer** - Generate loan offer for approved applications
7. **Accept/Decline Offer** - Applicant responds to offer
8. **Create Disbursement** - Initiate fund transfer

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes

## Data Storage

This application uses in-memory storage for demonstration purposes. Data is seeded with sample applications, documents, and offers on startup.