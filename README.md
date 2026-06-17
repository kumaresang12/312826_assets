# Insurance Claims Management API

API for managing insurance claims, policies, and payments.

## Features

- **Policies**: Create, read, update, and delete insurance policies
- **Claims**: Submit claims, track status, adjudicate (approve/deny)
- **Payments**: Process payments for approved claims
- **Dashboard**: View aggregate statistics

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
docker build -t insurance-claims-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 insurance-claims-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Policies
- `GET /api/v1/policies` - List all policies (with filtering and pagination)
- `POST /api/v1/policies` - Create a new policy
- `GET /api/v1/policies/{policy_id}` - Get policy details
- `PUT /api/v1/policies/{policy_id}` - Update a policy
- `DELETE /api/v1/policies/{policy_id}` - Delete a policy

### Claims
- `GET /api/v1/claims` - List all claims (with filtering and pagination)
- `POST /api/v1/claims` - Submit a new claim
- `GET /api/v1/claims/{claim_id}` - Get claim details
- `PUT /api/v1/claims/{claim_id}` - Update a claim
- `DELETE /api/v1/claims/{claim_id}` - Delete a claim
- `POST /api/v1/claims/{claim_id}/adjudicate` - Adjudicate a claim (approve/deny)

### Payments
- `GET /api/v1/payments` - List all payments (with filtering and pagination)
- `POST /api/v1/payments` - Create a new payment
- `GET /api/v1/payments/{payment_id}` - Get payment details
- `PUT /api/v1/payments/{payment_id}` - Update payment status

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Policy Types
- health
- property
- auto
- life

### Claim Statuses
- submitted
- under_review
- approved
- denied
- paid

### Payment Methods
- ach
- wire
- check
- debit_card

## Business Rules

1. Claims can only be created against active policies
2. Claims have SLA-based due dates by type:
   - Health: 5 days
   - Auto: 15 days
   - Life: 30 days
   - Property: 60 days
3. Claims can only be updated when status is "submitted" or "under_review"
4. Payments can only be created for approved claims
5. When a payment is completed, the claim status changes to "paid"