# Healthcare Billing & Insurance Processing API

RESTful API for hospital billing, claims management, insurance verification, and payment processing with HIPAA compliance.

## Features

- **Patient Management**: Register, update, and manage patient records with insurance information
- **Claims Processing**: Create, submit, and track insurance claims with line items
- **Payment Tracking**: Record and reconcile payments from insurers and patients
- **Denial Management**: Track claim denials and file appeals
- **Dashboard Analytics**: Real-time metrics on billing performance
- **Audit Logging**: HIPAA-compliant audit trail for all operations

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t healthcare-billing-api .

# Run the container
docker run -p 8000:8000 healthcare-billing-api
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Patients
- `GET /api/v1/patients` - List patients with search and filtering
- `POST /api/v1/patients` - Register a new patient
- `GET /api/v1/patients/{patient_id}` - Get patient details
- `PUT /api/v1/patients/{patient_id}` - Update patient information
- `DELETE /api/v1/patients/{patient_id}` - Delete patient record
- `POST /api/v1/patients/{patient_id}/verify-eligibility` - Verify insurance eligibility

### Claims
- `GET /api/v1/claims` - List claims with filtering
- `POST /api/v1/claims` - Create a new claim
- `GET /api/v1/claims/{claim_id}` - Get claim details with line items, payments, and denials
- `PUT /api/v1/claims/{claim_id}` - Update claim (draft only)
- `DELETE /api/v1/claims/{claim_id}` - Delete claim (draft only)
- `POST /api/v1/claims/{claim_id}/submit` - Submit claim for processing

### Claim Line Items
- `GET /api/v1/claims/{claim_id}/line-items` - List line items for a claim
- `POST /api/v1/claims/{claim_id}/line-items` - Add line item to claim
- `PUT /api/v1/claims/{claim_id}/line-items/{line_item_id}` - Update line item
- `DELETE /api/v1/claims/{claim_id}/line-items/{line_item_id}` - Remove line item

### Payments
- `GET /api/v1/payments` - List payments with filtering
- `POST /api/v1/payments` - Record a new payment
- `GET /api/v1/payments/{payment_id}` - Get payment details
- `PUT /api/v1/payments/{payment_id}` - Update payment record
- `POST /api/v1/payments/{payment_id}/reconcile` - Mark payment as reconciled

### Denials
- `GET /api/v1/denials` - List claim denials
- `POST /api/v1/denials` - Record a new denial
- `GET /api/v1/denials/{denial_id}` - Get denial details
- `PUT /api/v1/denials/{denial_id}` - Update denial record
- `POST /api/v1/denials/{denial_id}/appeal` - File an appeal

### Dashboard
- `GET /api/v1/dashboard/summary` - Billing performance metrics
- `GET /api/v1/dashboard/claims-by-status` - Claims grouped by status
- `GET /api/v1/dashboard/denial-trends` - Denial trends over time

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs for HIPAA compliance

## Sample Data

The application includes sample data with:
- 4 patients with various insurance configurations
- 3 claims with line items at different stages
- 1 payment record
- 1 denial record

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |

## Technology Stack

- **Framework**: FastAPI
- **Server**: Uvicorn
- **Validation**: Pydantic v2
- **Storage**: In-memory (development/demo purposes)