# LendFlow - Loan Management Platform

A complete loan management platform API built with FastAPI, providing loan application processing, document management, and payment tracking capabilities.

## Features

- **Customer Management**: Create and manage customer profiles with KYC information
- **Loan Processing**: Full loan application lifecycle from draft to disbursement
- **Document Management**: Upload and verify loan documents with status tracking
- **Payment Tracking**: Record and monitor loan payments with automatic principal/interest calculation
- **Dashboard Analytics**: Real-time statistics and loan portfolio insights

## Quick Start

### Using Docker

1. Build the image:
```bash
docker build -t lendflow-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 lendflow-api
```

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the server:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Customers
- `GET /api/v1/customers` - List all customers with search and pagination
- `POST /api/v1/customers` - Create new customer
- `GET /api/v1/customers/{id}` - Get customer details
- `PUT /api/v1/customers/{id}` - Update customer information

### Loans
- `GET /api/v1/loans` - List loans with filtering and pagination
- `POST /api/v1/loans` - Create loan application
- `GET /api/v1/loans/{id}` - Get loan details
- `PUT /api/v1/loans/{id}` - Update loan application
- `POST /api/v1/loans/{id}/submit` - Submit loan for underwriting

### Documents
- `GET /api/v1/documents` - List documents with filtering
- `POST /api/v1/documents` - Upload document
- `GET /api/v1/documents/{id}` - Get document details
- `PUT /api/v1/documents/{id}` - Update document verification status

### Payments
- `GET /api/v1/payments` - List payments with filtering
- `POST /api/v1/payments` - Record new payment
- `GET /api/v1/payments/{id}` - Get payment details

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Data Models

### Loan Statuses
- `draft` - Initial state, can be edited
- `submitted` - Submitted for review
- `under_review` - Being evaluated
- `approved` - Approved for disbursement
- `rejected` - Application rejected
- `disbursed` - Funds disbursed
- `closed` - Loan fully paid

### Product Types
- `personal` - Personal loans
- `home` - Home/mortgage loans  
- `auto` - Auto loans
- `sme` - Small business loans

### Document Types
- `identity` - ID verification documents
- `income` - Income proof documents
- `bank_statement` - Bank statements
- `collateral` - Collateral documentation
- `other` - Other supporting documents

### Payment Methods
- `ach` - ACH transfer
- `wire` - Wire transfer
- `check` - Check payment
- `cash` - Cash payment

## Sample Data

The application includes sample data for testing:
- 4 sample customers with realistic profiles
- 4 loan applications in various states
- Document uploads for loan processing
- Payment records with different statuses

## Architecture

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: Simple dict-based storage for demo purposes
- **Uvicorn**: ASGI server for production deployment

## Environment Variables

- `APP_BASE_PATH`: Base path for API routing (optional)

## Development

The application uses an in-memory data store that resets on restart. For production use, integrate with a proper database system like PostgreSQL.

### Project Structure
```
src/
├── __init__.py
├── main.py              # FastAPI app and configuration
├── schemas.py           # Pydantic models
├── database.py          # In-memory storage
├── models.py            # Data model definitions
├── routes/
│   └── api.py          # API route handlers
└── services/
    └── core.py         # Business logic
```

## Testing

Test the API using the interactive documentation at `/docs` or with curl:

```bash
# Create a customer
curl -X POST "http://localhost:8000/api/v1/customers" \
  -H "Content-Type: application/json" \
  -d '{
    "first_name": "Jane",
    "last_name": "Doe", 
    "email": "jane.doe@example.com",
    "phone": "555-0199",
    "date_of_birth": "1990-01-01",
    "ssn": "111-22-3333"
  }'

# Get dashboard stats
curl "http://localhost:8000/api/v1/dashboard/stats"