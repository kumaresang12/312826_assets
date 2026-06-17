# Insurance Claims Management System API

API for managing insurance claims, assessments, and settlements.

## Features

- **Policyholders**: Manage policyholder information and policies
- **Claims**: Submit and track insurance claims through their lifecycle
- **Assessments**: Create and manage damage assessments for claims
- **Documents**: Upload and manage claim-related documents
- **Settlements**: Process claim settlements and payments
- **Users**: Manage system users with role-based access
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

The API will be available at `http://localhost:8000`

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

Once running, access the interactive API documentation:

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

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
- `POST /api/v1/claims/{id}/assign` - Assign claim to processor
- `PATCH /api/v1/claims/{id}/status` - Update claim status

### Assessments
- `GET /api/v1/assessments` - List all assessments
- `POST /api/v1/assessments` - Create a new assessment
- `GET /api/v1/assessments/{id}` - Get assessment by ID
- `PUT /api/v1/assessments/{id}` - Update assessment
- `DELETE /api/v1/assessments/{id}` - Delete assessment
- `POST /api/v1/assessments/{id}/approve` - Approve or reject assessment

### Documents
- `GET /api/v1/documents` - List all documents
- `POST /api/v1/documents` - Upload a document
- `GET /api/v1/documents/{id}` - Get document by ID
- `DELETE /api/v1/documents/{id}` - Delete document

### Settlements
- `GET /api/v1/settlements` - List all settlements
- `POST /api/v1/settlements` - Create a settlement
- `GET /api/v1/settlements/{id}` - Get settlement by ID
- `PUT /api/v1/settlements/{id}` - Update settlement
- `DELETE /api/v1/settlements/{id}` - Delete settlement
- `POST /api/v1/settlements/{id}/approve` - Approve or reject settlement
- `POST /api/v1/settlements/{id}/process-payment` - Process payment

### Users
- `GET /api/v1/users` - List all users
- `POST /api/v1/users` - Create a new user
- `GET /api/v1/users/{id}` - Get user by ID
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Delete user

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Claim Workflow

1. **Submitted** - Initial FNOL claim submission
2. **Assigned** - Claim assigned to a processor
3. **In Review** - Assessment in progress
4. **Pending Approval** - Awaiting approval decision
5. **Approved/Denied** - Final decision made
6. **Settlement In Progress** - Settlement being processed
7. **Paid** - Settlement paid
8. **Closed** - Claim closed

## User Roles

- `policyholder` - Insurance customer
- `claims_processor` - Handles initial claim processing
- `underwriter` - Reviews and approves claims
- `settlement_specialist` - Manages settlements
- `finance` - Financial operations
- `auditor` - Compliance and audit
- `admin` - System administrator