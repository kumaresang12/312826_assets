# Claims Management Platform API

API for managing insurance claims, policyholders, and claim workflows.

## Features

- **Policyholder Management**: Create, read, update, and delete policyholders
- **Claims Processing**: Submit and manage insurance claims with status workflows
- **Document Management**: Upload and verify supporting documents
- **Payment Processing**: Create and track claim payments
- **Dashboard Analytics**: View summary statistics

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
docker build -t claims-management-platform .
```

2. Run the container:
```bash
docker run -p 8000:8000 claims-management-platform
```

## API Documentation

Once running, access:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Policyholders
- `GET /api/v1/policyholders` - List all policyholders
- `POST /api/v1/policyholders` - Create a new policyholder
- `GET /api/v1/policyholders/{id}` - Get policyholder by ID
- `PUT /api/v1/policyholders/{id}` - Update a policyholder
- `DELETE /api/v1/policyholders/{id}` - Delete a policyholder

### Claims
- `GET /api/v1/claims` - List all claims
- `POST /api/v1/claims` - Submit a new claim
- `GET /api/v1/claims/{id}` - Get claim by ID
- `PUT /api/v1/claims/{id}` - Update a claim
- `DELETE /api/v1/claims/{id}` - Delete a claim
- `PATCH /api/v1/claims/{id}/status` - Update claim status

### Documents
- `GET /api/v1/documents` - List all documents
- `POST /api/v1/documents` - Upload a new document
- `GET /api/v1/documents/{id}` - Get document by ID
- `PUT /api/v1/documents/{id}` - Update document metadata
- `DELETE /api/v1/documents/{id}` - Delete a document
- `PATCH /api/v1/documents/{id}/verify` - Verify or reject a document

### Payments
- `GET /api/v1/payments` - List all payments
- `POST /api/v1/payments` - Create a new payment
- `GET /api/v1/payments/{id}` - Get payment by ID

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

## Data Storage

This application uses in-memory storage for simplicity. Data is seeded with sample records on startup and will be reset when the application restarts.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |