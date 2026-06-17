# Health Claims Management System API

API for managing health insurance claims, policyholders, and approvals.

## Features

- **Policyholder Management**: Create, read, update, and delete policyholders
- **Claims Processing**: Submit, review, approve, and deny health insurance claims
- **Payment Processing**: Create and track payments for approved claims
- **Dashboard Statistics**: Real-time analytics on claims and payments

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
docker build -t health-claims-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 health-claims-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Policyholders
- `GET /api/v1/policyholders` - List all policyholders
- `POST /api/v1/policyholders` - Create a new policyholder
- `GET /api/v1/policyholders/{id}` - Get policyholder by ID
- `PUT /api/v1/policyholders/{id}` - Update policyholder
- `DELETE /api/v1/policyholders/{id}` - Delete policyholder

### Claims
- `GET /api/v1/claims` - List all claims
- `POST /api/v1/claims` - Submit a new claim
- `GET /api/v1/claims/{id}` - Get claim by ID
- `PUT /api/v1/claims/{id}` - Update claim
- `DELETE /api/v1/claims/{id}` - Delete claim
- `POST /api/v1/claims/{id}/approve` - Approve a claim
- `POST /api/v1/claims/{id}/deny` - Deny a claim

### Payments
- `GET /api/v1/payments` - List all payments
- `POST /api/v1/payments` - Create a new payment
- `GET /api/v1/payments/{id}` - Get payment by ID
- `PUT /api/v1/payments/{id}` - Update payment status

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Business Rules

### Claims
- Claims require a valid policyholder
- Approval levels are determined by billed amount:
  - L1: ≤ $50,000
  - L2: ≤ $250,000
  - Medical Review: > $250,000
- Approved amount cannot exceed billed amount
- Only claims in 'submitted' or 'in_review' status can be updated
- Only claims in 'submitted' status can be deleted

### Payments
- Payments can only be created for approved claims
- Payment amount cannot exceed remaining approved amount
- Claim status automatically updates to 'paid' when total completed payments equal approved amount

### Policyholders
- Email must be unique across all policyholders
- Policyholders with existing claims cannot be deleted
- Member ID is auto-generated on creation