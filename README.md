# Personal Loan Application API

A FastAPI-based personal loan application management system that handles customer registration, loan applications, document uploads, and support tickets.

## Features

- **Customer Management**: Register and manage customer accounts
- **Loan Applications**: Create, update, and submit loan applications with payment calculations
- **Document Handling**: Upload and manage loan-related documents
- **Support System**: Create and track customer support tickets
- **In-Memory Storage**: Uses in-memory dict storage for development and testing

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run the container
docker build -t personal-loan-api .
docker run -p 8000:8000 personal-loan-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

- **API Documentation**: `http://localhost:8000/docs`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Overview

### Customer Management
- `POST /api/v1/customers` - Register new customer
- `GET /api/v1/customers/{id}` - Get customer details
- `PUT /api/v1/customers/{id}` - Update customer information

### Loan Applications
- `GET /api/v1/loan-applications` - List customer's loan applications
- `POST /api/v1/loan-applications` - Create new loan application
- `GET /api/v1/loan-applications/{id}` - Get loan application details
- `PUT /api/v1/loan-applications/{id}` - Update loan application
- `POST /api/v1/loan-applications/{id}/submit` - Submit loan application
- `POST /api/v1/loan-applications/{id}/calculate-payment` - Calculate monthly payment

### Document Management
- `GET /api/v1/documents` - List documents for loan application
- `POST /api/v1/documents` - Upload document
- `GET /api/v1/documents/{id}` - Get document details
- `DELETE /api/v1/documents/{id}` - Delete document

### Support Tickets
- `GET /api/v1/support-tickets` - List customer's support tickets
- `POST /api/v1/support-tickets` - Create support ticket

## Sample Data

The application comes pre-loaded with sample data including:

- **3 customers** with different profiles
- **3 loan applications** in various statuses
- **2 documents** with verified status
- **2 support tickets** covering common scenarios

## Configuration

The application supports environment-based configuration via `.env` file:

```bash
# Copy the example environment file
cp .env.example .env

# Edit configuration as needed
APP_BASE_PATH=  # Set to empty string for root path deployment
```

## Business Rules

- **Email Validation**: Customer emails must be unique
- **Loan Amounts**: Between $1,000 and $100,000
- **Loan Terms**: 24, 36, 48, or 60 months only
- **Application Updates**: Only allowed when status is 'draft'
- **Payment Calculations**: Uses fixed 12% APR with standard amortization
- **Reference Numbers**: Auto-generated daily sequence (LN-YYYYMMDD-XXXXX)
- **Ticket Numbers**: Auto-generated daily sequence (TK-YYYYMMDD-XXXXX)

## Development Notes

- Built with **FastAPI** and **Pydantic** for robust API validation
- Uses **in-memory dict storage** - data persists only during application runtime
- Includes comprehensive **OpenAPI/Swagger** documentation
- Follows **RESTful API** design principles
- **CORS enabled** for frontend integration