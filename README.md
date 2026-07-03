# Loan Management System API

API for managing loan applications, risk assessment, and EMI tracking.

## Features

- **Customer Management**: Create, read, update, and delete customers with KYC verification
- **Loan Applications**: Full lifecycle management from draft to disbursement
- **Risk Assessment**: Automated risk scoring and decision rules
- **EMI Payments**: Track and record EMI payments
- **Dashboard**: Real-time summary statistics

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
docker build -t loan-management-system .
```

2. Run the container:
```bash
docker run -p 8000:8000 loan-management-system
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Customers
- `GET /api/v1/customers` - List all customers
- `POST /api/v1/customers` - Create a new customer
- `GET /api/v1/customers/{customer_id}` - Get customer by ID
- `PUT /api/v1/customers/{customer_id}` - Update customer
- `DELETE /api/v1/customers/{customer_id}` - Delete customer

### Loan Applications
- `GET /api/v1/loan-applications` - List all loan applications
- `POST /api/v1/loan-applications` - Create a new loan application
- `GET /api/v1/loan-applications/{application_id}` - Get application by ID
- `PUT /api/v1/loan-applications/{application_id}` - Update application
- `DELETE /api/v1/loan-applications/{application_id}` - Delete application
- `POST /api/v1/loan-applications/{application_id}/submit` - Submit for review
- `POST /api/v1/loan-applications/{application_id}/approve` - Approve application
- `POST /api/v1/loan-applications/{application_id}/reject` - Reject application

### EMI Payments
- `GET /api/v1/emi-payments` - List all EMI payments
- `POST /api/v1/emi-payments` - Create EMI payment schedule
- `GET /api/v1/emi-payments/{payment_id}` - Get EMI payment by ID
- `PUT /api/v1/emi-payments/{payment_id}` - Update EMI payment
- `POST /api/v1/emi-payments/{payment_id}/record-payment` - Record payment

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)

## Loan Types Supported

- **Personal Loans**: Interest rate range 10-24%
- **Home Loans**: Interest rate range 7-12%
- **Auto Loans**: Interest rate range 8-15%
- **SME Loans**: Interest rate range 12-20%

## KYC Status

- `pending` - Initial status
- `verified` - Customer documents verified
- `rejected` - Customer KYC rejected

## Application Status Flow

1. `draft` - Initial status, editable
2. `submitted` - Submitted for review
3. `under_review` - Under credit assessment
4. `approved` - Application approved
5. `rejected` - Application rejected
6. `disbursed` - Loan amount disbursed