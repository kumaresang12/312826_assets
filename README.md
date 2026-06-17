# Insurance Claims Management System API

API for managing insurance claims, assessments, and settlements.

## Features

- **Policyholder Management**: Create, read, update, and delete policyholders
- **Claims Processing**: FNOL submission, claim assignment, status tracking
- **Assessments**: Damage assessments with approval workflow
- **Settlements**: Payment processing and tracking
- **Document Management**: Upload and manage claim-related documents
- **User Management**: Role-based user administration
- **Dashboard**: Real-time statistics and metrics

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

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Policyholders
- `GET /api/v1/policyholders` - List policyholders
- `POST /api/v1/policyholders` - Create policyholder
- `GET /api/v1/policyholders/{id}` - Get policyholder
- `PUT /api/v1/policyholders/{id}` - Update policyholder
- `DELETE /api/v1/policyholders/{id}` - Delete policyholder

### Claims
- `GET /api/v1/claims` - List claims
- `POST /api/v1/claims` - Create claim (FNOL)
- `GET /api/v1/claims/{id}` - Get claim
- `PUT /api/v1/claims/{id}` - Update claim
- `DELETE /api/v1/claims/{id}` - Delete claim
- `POST /api/v1/claims/{id}/submit` - Submit draft claim
- `POST /api/v1/claims/{id}/assign` - Assign claim to processor

### Assessments
- `GET /api/v1/assessments` - List assessments
- `POST /api/v1/assessments` - Create assessment
- `GET /api/v1/assessments/{id}` - Get assessment
- `PUT /api/v1/assessments/{id}` - Update assessment
- `DELETE /api/v1/assessments/{id}` - Delete assessment
- `POST /api/v1/assessments/{id}/approve` - Approve assessment
- `POST /api/v1/assessments/{id}/deny` - Deny assessment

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
- `DELETE /api/v1/users/{id}` - Delete user (soft delete)

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Claim Status Workflow

```
draft → submitted → assigned → in_review → approved/denied → settled → closed
```

## User Roles

- `policyholder` - Insurance policy holder
- `claims_processor` - Processes and reviews claims
- `underwriter` - Assesses risk and approves claims
- `settlement_specialist` - Handles payment settlements
- `finance` - Financial operations
- `auditor` - Audit and compliance

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)