# Lending Platform API

Complete lending platform with customer portal, loan management, and payment processing.

## Features

- **Customer Management**: Create, update, and search customers with KYC tracking
- **Loan Processing**: Full loan lifecycle from application to disbursement 
- **Payment Processing**: EMI schedule generation and payment tracking
- **Document Management**: Upload and verify customer documents
- **In-memory Storage**: No database dependencies for easy deployment

## Quick Start

### Using Docker

```bash
docker build -t lending-platform-api .
docker run -p 8000:8000 lending-platform-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **OpenAPI/Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/api/v1/health

## Core Endpoints

### Customer Management
- `GET /api/v1/customers` - List customers with filtering and search
- `POST /api/v1/customers` - Create new customer
- `GET /api/v1/customers/{id}` - Get customer details
- `PUT /api/v1/customers/{id}` - Update customer

### Loan Management  
- `GET /api/v1/loans` - List loans with filtering
- `POST /api/v1/loans` - Create loan application
- `GET /api/v1/loans/{id}` - Get loan details
- `PUT /api/v1/loans/{id}` - Update loan status/terms
- `GET /api/v1/loans/{id}/emi-schedule` - Generate EMI schedule

### Payment Processing
- `GET /api/v1/payments` - List payments with filtering
- `POST /api/v1/payments` - Process payment
- `GET /api/v1/payments/{id}` - Get payment details

### Document Management
- `GET /api/v1/documents` - List documents with filtering
- `POST /api/v1/documents` - Upload document
- `GET /api/v1/documents/{id}` - Get document details  
- `DELETE /api/v1/documents/{id}` - Delete document

## Sample Data

The application automatically seeds with sample data:
- 3 customers with different employment types
- 3 loan applications (personal, home, auto)
- 2 payment records
- 3 documents (identity, income, bank statement)

## Business Logic

### Loan Processing
- Loan applications start in "pending" status
- Sequential loan numbers (LN-000001, LN-000002, etc.)
- EMI calculation uses standard amortization formula
- Supports loan amounts from $1,000 to unlimited

### Payment Processing  
- Sequential payment numbers (PY-000001, PY-000002, etc.)
- Supports multiple payment methods
- Payment validation against loan existence

### Document Management
- Base64 file upload with automatic size calculation
- Document type categorization
- Customer and loan association
- Status tracking (uploaded, processing, verified, rejected)

## Architecture

- **FastAPI**: Modern Python web framework
- **Pydantic v2**: Data validation and serialization
- **In-Memory Storage**: Dict-based storage (no database required)
- **Docker Ready**: Single container deployment
- **Type Safe**: Full type hints throughout

## Configuration

Environment variables can be set in `.env` file:

```env
APP_BASE_PATH=""        # API path prefix (optional)
DEBUG=false            # Debug mode
ENVIRONMENT=production # Environment name
```

## Development

The codebase follows clean architecture principles:

- `src/main.py` - FastAPI application and middleware
- `src/routes/api.py` - HTTP route handlers  
- `src/services/core.py` - Business logic and data operations
- `src/schemas.py` - Pydantic models for validation
- `src/database.py` - In-memory store management
- `src/models.py` - Data model definitions

All business logic is contained in the service layer for easy testing and maintainability.