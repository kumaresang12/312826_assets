# Hospital Billing and Insurance Processing System API

RESTful API for managing insurance eligibility verification, claims processing, and payment reconciliation.

## Features

- **Patient Management**: Create, update, and manage patient records with insurance information
- **Insurance Payer Management**: Maintain a database of insurance payers and their details
- **Claims Processing**: Create, submit, and track insurance claims with line items
- **Payment Reconciliation**: Record and track payments against claims
- **Eligibility Verification**: Verify patient insurance eligibility
- **Dashboard Analytics**: View claims statistics and breakdowns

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
docker build -t hospital-billing-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 hospital-billing-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Patients
- `GET /api/v1/patients` - List all patients
- `POST /api/v1/patients` - Create a new patient
- `GET /api/v1/patients/{patient_id}` - Get patient by ID
- `PUT /api/v1/patients/{patient_id}` - Update patient
- `DELETE /api/v1/patients/{patient_id}` - Delete patient
- `POST /api/v1/patients/{patient_id}/eligibility` - Verify insurance eligibility

### Insurance Payers
- `GET /api/v1/insurance-payers` - List all payers
- `POST /api/v1/insurance-payers` - Create a new payer
- `GET /api/v1/insurance-payers/{payer_id}` - Get payer by ID
- `PUT /api/v1/insurance-payers/{payer_id}` - Update payer
- `DELETE /api/v1/insurance-payers/{payer_id}` - Delete payer

### Claims
- `GET /api/v1/claims` - List all claims
- `POST /api/v1/claims` - Create a new claim
- `GET /api/v1/claims/{claim_id}` - Get claim details
- `PUT /api/v1/claims/{claim_id}` - Update claim
- `DELETE /api/v1/claims/{claim_id}` - Delete claim (draft only)
- `POST /api/v1/claims/{claim_id}/submit` - Submit claim

### Claim Line Items
- `GET /api/v1/claims/{claim_id}/line-items` - List line items
- `POST /api/v1/claims/{claim_id}/line-items` - Add line item
- `PUT /api/v1/claims/{claim_id}/line-items/{line_item_id}` - Update line item
- `DELETE /api/v1/claims/{claim_id}/line-items/{line_item_id}` - Remove line item

### Payments
- `GET /api/v1/payments` - List all payments
- `POST /api/v1/payments` - Record a payment
- `GET /api/v1/payments/{payment_id}` - Get payment details
- `PUT /api/v1/payments/{payment_id}` - Update payment
- `DELETE /api/v1/payments/{payment_id}` - Delete payment

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/claims-by-status` - Get claims breakdown by status
- `GET /api/v1/dashboard/recent-claims` - Get recent claims

## Data Storage

This application uses an in-memory data store. Data will be reset when the application restarts. Sample data is automatically seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path for all routes (default: empty)