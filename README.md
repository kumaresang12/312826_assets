# Loan Management Platform API

Basel III-compliant Loan Management Platform for banks and financial institutions.

## Features

- **Customer Management**: Create, update, and manage customer profiles with KYC status tracking
- **Loan Management**: Full loan lifecycle management from application to closure
- **Payment Processing**: Record and track loan payments with principal/interest split
- **Risk Management**: Basel III compliant risk ratings and ECL staging
- **Dashboard**: Real-time analytics and summary statistics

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

3. Access the API at `http://localhost:8000`
4. View API documentation at `http://localhost:8000/docs`

### Docker

1. Build the image:
```bash
docker build -t loan-management-platform .
```

2. Run the container:
```bash
docker run -p 8000:8000 loan-management-platform
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Customers
- `GET /api/v1/customers` - List all customers with filtering and pagination
- `POST /api/v1/customers` - Create a new customer
- `GET /api/v1/customers/{customer_id}` - Get customer by ID
- `PUT /api/v1/customers/{customer_id}` - Update customer details
- `DELETE /api/v1/customers/{customer_id}` - Delete a customer

### Loans
- `GET /api/v1/loans` - List all loans with filtering and pagination
- `POST /api/v1/loans` - Create a new loan application
- `GET /api/v1/loans/{loan_id}` - Get loan by ID
- `PUT /api/v1/loans/{loan_id}` - Update loan details
- `DELETE /api/v1/loans/{loan_id}` - Delete a loan (draft only)
- `POST /api/v1/loans/{loan_id}/approve` - Approve a loan
- `POST /api/v1/loans/{loan_id}/reject` - Reject a loan

### Payments
- `GET /api/v1/payments` - List all payments with filtering
- `POST /api/v1/payments` - Record a new payment
- `GET /api/v1/payments/{payment_id}` - Get payment by ID

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

## Loan Types and Limits

| Type | Min Amount | Max Amount | Min Tenure | Max Tenure |
|------|------------|------------|------------|------------|
| Personal | ₹1,000 | ₹50,000 | 12 months | 60 months |
| Home | ₹50,000 | ₹10,00,000 | 120 months | 360 months |
| Auto | ₹5,000 | ₹1,00,000 | 24 months | 84 months |
| SME | ₹10,000 | ₹5,00,000 | 12 months | 120 months |

## Risk Weights (Basel III)

| Loan Type | Risk Weight |
|-----------|-------------|
| Personal | 75% |
| Home | 50% |
| Auto | 50% |
| SME | 75% |

## ECL Staging

- **Stage 1**: 0-30 days past due
- **Stage 2**: 31-90 days past due
- **Stage 3**: >90 days past due (NPA)

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (optional, default: empty)