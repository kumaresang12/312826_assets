# Form Migration Management API

API for managing form migrations from Angular to React, including customer onboarding, billing, and claim submission forms.

## Features

- **Customer Management**: Full CRUD operations for customer onboarding with validation
- **Billing Records**: Invoice management with overdue tracking
- **Claims Processing**: Claim submission and status tracking workflow
- **Dashboard Statistics**: Aggregated metrics for all entities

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
docker build -t form-migration-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 form-migration-api
```

## API Documentation

Once running, access the interactive API documentation:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Customers
- `GET /api/v1/customers` - List customers with filtering and pagination
- `POST /api/v1/customers` - Create a new customer
- `GET /api/v1/customers/{customer_id}` - Get customer by ID
- `PUT /api/v1/customers/{customer_id}` - Update customer
- `DELETE /api/v1/customers/{customer_id}` - Delete customer
- `POST /api/v1/customers/{customer_id}/validate` - Validate form fields

### Billing Records
- `GET /api/v1/billing-records` - List billing records with filtering
- `POST /api/v1/billing-records` - Create billing record
- `GET /api/v1/billing-records/{billing_id}` - Get billing record
- `PUT /api/v1/billing-records/{billing_id}` - Update billing record
- `DELETE /api/v1/billing-records/{billing_id}` - Delete billing record

### Claims
- `GET /api/v1/claims` - List claims with filtering
- `POST /api/v1/claims` - Create claim
- `GET /api/v1/claims/{claim_id}` - Get claim
- `PUT /api/v1/claims/{claim_id}` - Update claim
- `DELETE /api/v1/claims/{claim_id}` - Delete claim (draft only)
- `POST /api/v1/claims/{claim_id}/submit` - Submit draft claim for review

### Dashboard
- `GET /api/v1/dashboard/stats` - Get aggregated statistics

## Data Storage

This API uses in-memory storage. Data persists only for the lifetime of the process and is seeded with sample data on startup.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path for reverse proxy setups | (empty) |

## Project Structure

```
├── src/
│   ├── __init__.py
│   ├── database.py      # In-memory store
│   ├── models.py        # Collection keys
│   ├── schemas.py       # Pydantic models
│   ├── main.py          # FastAPI application
│   ├── routes/
│   │   └── api.py       # API route handlers
│   └── services/
│       └── core.py      # Business logic
├── app.py               # Uvicorn entry point
├── requirements.txt
├── Dockerfile
└── README.md