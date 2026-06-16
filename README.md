# Hospital Billing & Insurance Processing System API

RESTful API for healthcare billing, claims management, and insurance processing.

## Features

- **Patient Management**: Create, update, and manage patient records with insurance information
- **Insurance Eligibility**: Verify patient insurance eligibility
- **Claims Processing**: Create, submit, and track insurance claims
- **Line Item Management**: Manage claim line items with CPT codes
- **Payment Processing**: Record and reconcile payments
- **Denial Management**: Track and appeal claim denials
- **Dashboard Analytics**: View billing statistics and trends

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

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Patients
- `GET /api/v1/patients` - List patients with filtering and pagination
- `POST /api/v1/patients` - Create a new patient
- `GET /api/v1/patients/{patient_id}` - Get patient by ID
- `PUT /api/v1/patients/{patient_id}` - Update patient
- `DELETE /api/v1/patients/{patient_id}` - Delete patient
- `POST /api/v1/patients/{patient_id}/verify-eligibility` - Verify insurance eligibility

### Claims
- `GET /api/v1/claims` - List claims with filtering and pagination
- `POST /api/v1/claims` - Create a new claim
- `GET /api/v1/claims/{claim_id}` - Get claim by ID
- `PUT /api/v1/claims/{claim_id}` - Update claim
- `DELETE /api/v1/claims/{claim_id}` - Delete draft claim
- `POST /api/v1/claims/{claim_id}/submit` - Submit claim to clearinghouse

### Claim Line Items
- `GET /api/v1/claims/{claim_id}/line-items` - List line items for a claim
- `POST /api/v1/claims/{claim_id}/line-items` - Add line item to claim
- `PUT /api/v1/claims/{claim_id}/line-items/{line_item_id}` - Update line item
- `DELETE /api/v1/claims/{claim_id}/line-items/{line_item_id}` - Delete line item

### Payments
- `GET /api/v1/payments` - List payments with filtering
- `POST /api/v1/payments` - Record a new payment
- `GET /api/v1/payments/{payment_id}` - Get payment by ID
- `PUT /api/v1/payments/{payment_id}` - Update payment
- `POST /api/v1/payments/{payment_id}/reconcile` - Reconcile payment with claim

### Denials
- `GET /api/v1/denials` - List denials with filtering
- `GET /api/v1/denials/{denial_id}` - Get denial by ID
- `PUT /api/v1/denials/{denial_id}` - Update denial
- `POST /api/v1/denials/{denial_id}/appeal` - File an appeal

### Dashboard
- `GET /api/v1/dashboard/summary` - Get billing summary statistics
- `GET /api/v1/dashboard/claims-trend` - Get claims trend data
- `GET /api/v1/dashboard/denial-analysis` - Get denial analysis breakdown

## Data Storage

This application uses an in-memory data store for simplicity. Data is seeded on startup with sample patients, claims, payments, and denials. Data will be reset when the application restarts.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)