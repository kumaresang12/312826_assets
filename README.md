# Health Claims Processing API

API for managing health and medical insurance claims, policyholders, and approvals.

## Features

- **Policyholders**: Manage policyholder information, coverage types, and eligibility verification
- **Claims**: Submit, track, and process health insurance claims through workflow stages
- **Approvals**: Multi-level approval workflow (L1, L2, Medical Reviewer) based on claim amounts
- **Payments**: Process payments for approved claims via ACH, EFT, wire, or check
- **Dashboard**: View statistics and recent claims activity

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
- `GET /api/v1/health` - Service health status

### Policyholders
- `GET /api/v1/policyholders` - List all policyholders (with filtering, sorting, pagination)
- `POST /api/v1/policyholders` - Create a new policyholder
- `GET /api/v1/policyholders/{id}` - Get policyholder details
- `PUT /api/v1/policyholders/{id}` - Update policyholder
- `DELETE /api/v1/policyholders/{id}` - Delete policyholder
- `POST /api/v1/policyholders/{id}/verify-eligibility` - Verify coverage eligibility

### Claims
- `GET /api/v1/claims` - List all claims (with filtering, sorting, pagination)
- `POST /api/v1/claims` - Submit a new claim
- `GET /api/v1/claims/{id}` - Get claim details
- `PUT /api/v1/claims/{id}` - Update claim
- `DELETE /api/v1/claims/{id}` - Delete claim (only if submitted status)
- `POST /api/v1/claims/{id}/advance-workflow` - Advance claim through workflow

### Approvals
- `GET /api/v1/approvals` - List all approval requests
- `POST /api/v1/approvals` - Create approval request
- `GET /api/v1/approvals/{id}` - Get approval details
- `PUT /api/v1/approvals/{id}` - Update approval decision

### Payments
- `GET /api/v1/payments` - List all payments
- `POST /api/v1/payments` - Create payment for approved claim
- `GET /api/v1/payments/{id}` - Get payment details
- `PUT /api/v1/payments/{id}` - Update payment status

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-claims` - Get recent claims

## Workflow Stages

Claims progress through the following stages:
1. **Intake** - Initial submission
2. **Validation** - Data verification
3. **Triage** - Routing decision
4. **Approval** - Review and approval/denial
5. **Payment** - Payment processing
6. **Closed** - Final state

## Approval Levels

Approval level is auto-determined by claim amount:
- **L1**: $0 - $50,000
- **L2**: $50,000 - $250,000
- **Medical Reviewer**: > $250,000

## API Documentation

Interactive API documentation available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`