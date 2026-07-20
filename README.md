# Loan Application API

FastAPI application for loan application processing with credit bureau integration.

## Features

- **Loan Applications**: Create and manage personal and auto loan applications
- **Credit Bureau Integration**: Pull tri-merge credit reports with simulated bureau data
- **Automated Decisioning**: Rule-based loan approval/decline with interest rate tiers
- **Document Management**: Upload and e-signature workflow for loan documents
- **Payment Processing**: Handle loan payments and set up automatic payment schedules
- **RESTful API**: Complete OpenAPI 3.0 compliant REST API

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t loan-api .
docker run -p 8000:8000 loan-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **OpenAPI JSON**: http://localhost:8000/openapi.json

## Key Endpoints

### Applications
- `GET /api/v1/applications` - List loan applications with filtering and pagination
- `POST /api/v1/applications` - Create new loan application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update application
- `POST /api/v1/applications/{id}/submit` - Submit application for decisioning

### Credit Reports
- `POST /api/v1/credit-reports` - Pull tri-merge credit report
- `GET /api/v1/credit-reports/{applicant_id}` - Get credit report

### Decisions
- `POST /api/v1/decisions` - Evaluate loan decision

### Documents
- `POST /api/v1/documents` - Upload document
- `POST /api/v1/documents/{id}/sign` - Initiate e-signature

### Payments
- `GET /api/v1/payments` - List payments
- `POST /api/v1/payments` - Process payment
- `POST /api/v1/autopay` - Set up automatic payments

## Business Rules

### Loan Limits
- **Personal loans**: $1,000 - $50,000
- **Auto loans**: $5,000 - $150,000

### Credit Decisioning
- **Decline**: Credit score < 600 OR DTI > 50%
- **Manual Review**: Credit score 600-650 with recent delinquencies
- **Approve**: Credit score > 650 AND DTI < 43%

### Interest Rate Tiers
- **750+ score**: 6.99% APR
- **700-749 score**: 9.99% APR  
- **650-699 score**: 12.99% APR
- **< 650 score**: Manual review required

### Document Requirements
- **Personal loans**: Income verification + Identity
- **Auto loans**: Income verification + Identity + Vehicle title + Insurance

## Data Storage

This application uses in-memory storage for simplicity. Data is reset when the application restarts. In production, you would integrate with:

- **Database**: PostgreSQL or MySQL for persistent storage
- **Credit Bureaus**: Equifax, Experian, TransUnion APIs
- **Payment Processors**: Stripe, Plaid for ACH/card processing
- **Document Storage**: AWS S3 with encryption
- **E-signature**: DocuSign or HelloSign integration

## Architecture

```
├── src/
│   ├── main.py              # FastAPI app with CORS and static files
│   ├── database.py          # In-memory store management
│   ├── models.py            # Data model definitions
│   ├── schemas.py           # Pydantic request/response models
│   ├── routes/
│   │   └── api.py           # API route handlers
│   └── services/
│       └── core.py          # Business logic and CRUD operations
├── app.py                   # Uvicorn entry point
├── requirements.txt         # Python dependencies
├── Dockerfile              # Container configuration
└── README.md               # This file
```

## Sample Data

The application seeds with sample loan applications on startup:

1. **John Smith** - $15K personal loan for debt consolidation
2. **Sarah Johnson** - $25K auto loan for Honda Civic  
3. **Michael Davis** - $8K personal loan for home improvement

Applications are automatically processed through credit checks and decisioning when submitted.

## Health Check

```bash
curl http://localhost:8000/api/v1/health
```

Returns `{"status": "healthy"}` when the service is running.