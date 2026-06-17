# Insurance Claims Management System API

API for managing insurance claims, assessments, and settlements.

## Features

- **Policyholders**: Manage policyholder information
- **Claims**: Submit and track insurance claims (FNOL)
- **Assessments**: Create and manage claim assessments
- **Settlements**: Process claim settlements and payments
- **Documents**: Attach and manage claim documents
- **Users**: Manage system users with role-based access
- **Dashboard**: View aggregated statistics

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

3. Access the API at http://localhost:8000

### Using Docker

1. Build the image:
```bash
docker build -t insurance-claims-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 insurance-claims-api
```

## API Documentation

- Interactive docs: http://localhost:8000/docs
- OpenAPI spec: http://localhost:8000/openapi.json

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Policyholders
- `GET /api/v1/policyholders` - List policyholders
- `POST /api/v1/policyholders` - Create policyholder
- `GET /api/v1/policyholders/{id}` - Get policyholder
- `PUT /api/v1/policyholders/{id}` - Update policyholder
- `DELETE /api/v1/policyholders/{id}` - Delete policyholder

### Claims
- `GET /api/v1/claims` - List claims with filtering
- `POST /api/v1/claims` - Create claim (FNOL)
- `GET /api/v1/claims/{id}` - Get claim details
- `PUT /api/v1/claims/{id}` - Update claim
- `DELETE /api/v1/claims/{id}` - Delete claim (draft only)
- `POST /api/v1/claims/{id}/assign` - Assign claim to processor
- `PATCH /api/v1/claims/{id}/status` - Update claim status

### Assessments
- `GET /api/v1/assessments` - List assessments
- `POST /api/v1/assessments` - Create assessment
- `GET /api/v1/assessments/{id}` - Get assessment
- `PUT /api/v1/assessments/{id}` - Update assessment
- `DELETE /api/v1/assessments/{id}` - Delete assessment
- `POST /api/v1/assessments/{id}/approve` - Approve assessment
- `POST /api/v1/assessments/{id}/reject` - Reject assessment

### Settlements
- `GET /api/v1/settlements` - List settlements
- `POST /api/v1/settlements` - Create settlement
- `GET /api/v1/settlements/{id}` - Get settlement
- `PUT /api/v1/settlements/{id}` - Update settlement
- `DELETE /api/v1/settlements/{id}` - Delete settlement
- `POST /api/v1/settlements/{id}/approve` - Approve settlement
- `POST /api/v1/settlements/{id}/process-payment` - Process payment

### Documents
- `GET /api/v1/documents` - List documents
- `POST /api/v1/documents` - Upload document
- `GET /api/v1/documents/{id}` - Get document
- `DELETE /api/v1/documents/{id}` - Delete document

### Users
- `GET /api/v1/users` - List users
- `POST /api/v1/users` - Create user
- `GET /api/v1/users/{id}` - Get user
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Delete user

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Claim Status Flow

```
draft → submitted → assigned → in_review → pending_approval → approved → settled → closed
                                                           ↘ denied → closed
```

## User Roles

- `policyholder` - Customer/policy holder
- `claims_processor` - Processes claims
- `underwriter` - Reviews and approves claims
- `settlement_specialist` - Handles settlements
- `finance` - Financial operations
- `auditor` - Audit and compliance

## Data Storage

This application uses in-memory storage for demonstration purposes. Data is populated with sample records on startup and persists only for the lifetime of the application process.