# Claims Management Platform API

API for managing insurance claims, policies, documents, and approval workflows.

## Features

- **Policyholders Management**: Create, read, update, and delete policyholders
- **Claims Processing**: Submit and track insurance claims through approval workflows
- **Document Management**: Upload and manage supporting documents for claims
- **Approval Workflows**: Multi-level approval system based on claim amount
- **Dashboard Statistics**: Real-time metrics and analytics

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Clone the repository and navigate to the project directory

2. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Using Docker

1. Build the Docker image:
```bash
docker build -t claims-management-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 claims-management-api
```

## API Documentation

Once the server is running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Policyholders
- `GET /api/v1/policyholders` - List all policyholders
- `POST /api/v1/policyholders` - Create a new policyholder
- `GET /api/v1/policyholders/{id}` - Get policyholder by ID
- `PUT /api/v1/policyholders/{id}` - Update a policyholder
- `DELETE /api/v1/policyholders/{id}` - Delete a policyholder

### Claims
- `GET /api/v1/claims` - List all claims
- `POST /api/v1/claims` - Create a new claim
- `GET /api/v1/claims/{id}` - Get claim by ID
- `PUT /api/v1/claims/{id}` - Update a claim
- `DELETE /api/v1/claims/{id}` - Delete a claim
- `POST /api/v1/claims/{id}/submit` - Submit a claim for review

### Documents
- `GET /api/v1/documents` - List all documents
- `POST /api/v1/documents` - Upload a new document
- `GET /api/v1/documents/{id}` - Get document by ID
- `DELETE /api/v1/documents/{id}` - Delete a document

### Approvals
- `GET /api/v1/approvals` - List all approvals
- `POST /api/v1/approvals` - Create a new approval record
- `GET /api/v1/approvals/{id}` - Get approval by ID
- `PUT /api/v1/approvals/{id}` - Update an approval decision

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Business Rules

### Claim Status Flow
1. `draft` - Initial state when claim is created
2. `submitted` - After claim is submitted with required documents
3. `under_review` - When approval process begins
4. `approved` / `rejected` - Final decision
5. `paid` - After approved claim is paid out

### Approval Levels
- Claims ≤ $1,000: Junior approval only
- Claims $1,001 - $10,000: Junior + Senior approval
- Claims > $10,000: Junior + Senior + Manager approval

### Validation Rules
- Email must be unique across policyholders
- Policy number must be unique
- Claims can only be edited/deleted in draft status
- At least one document must be attached before submitting a claim

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |

## Project Structure

```
├── src/
│   ├── __init__.py
│   ├── database.py      # In-memory store
│   ├── main.py          # FastAPI application
│   ├── models.py        # Entity keys
│   ├── schemas.py       # Pydantic models
│   ├── routes/
│   │   ├── __init__.py
│   │   └── api.py       # API route handlers
│   └── services/
│       ├── __init__.py
│       └── core.py      # Business logic
├── app.py               # Entry point
├── requirements.txt
├── Dockerfile
└── README.md