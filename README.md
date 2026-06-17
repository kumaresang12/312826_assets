# Insurance Claims Management API

API for managing insurance claims, documents, and payments.

## Features

- **Claims Management**: Create, read, update, delete insurance claims
- **Claim Adjudication**: Approve or deny claims with adjuster notes
- **Document Management**: Upload and manage claim-related documents
- **Payment Processing**: Initiate and track payments for approved claims
- **Dashboard Statistics**: Real-time overview of claims and payments

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the server:
```bash
python app.py
```

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t insurance-claims-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 insurance-claims-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Claims
- `GET /api/v1/claims` - List all claims with filtering and pagination
- `POST /api/v1/claims` - Create a new claim
- `GET /api/v1/claims/{claim_id}` - Get claim details
- `PUT /api/v1/claims/{claim_id}` - Update a claim
- `DELETE /api/v1/claims/{claim_id}` - Delete a claim
- `POST /api/v1/claims/{claim_id}/adjudicate` - Approve or deny a claim

### Documents
- `GET /api/v1/documents` - List all documents
- `POST /api/v1/documents` - Upload a new document
- `GET /api/v1/documents/{document_id}` - Get document details
- `DELETE /api/v1/documents/{document_id}` - Delete a document

### Payments
- `GET /api/v1/payments` - List all payments
- `POST /api/v1/payments` - Initiate a new payment
- `GET /api/v1/payments/{payment_id}` - Get payment details
- `PUT /api/v1/payments/{payment_id}` - Update payment status

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Claim Types
- `health` - Health insurance claims (5-day SLA)
- `property` - Property insurance claims (60-day SLA)
- `auto` - Auto insurance claims (15-day SLA)
- `life` - Life insurance claims (30-day SLA)

## Claim Statuses
- `submitted` - Initial status when claim is created
- `under_review` - Claim is being reviewed
- `approved` - Claim has been approved
- `denied` - Claim has been denied
- `paid` - All payments have been completed

## Payment Methods
- `ach` - ACH transfer
- `wire` - Wire transfer
- `check` - Check payment
- `debit_card` - Debit card payment

## Document Types
- `medical_record` - Medical records
- `invoice` - Invoices and bills
- `photo` - Photos and images
- `police_report` - Police reports
- `id_document` - Identification documents
- `other` - Other document types