# Loan Management Platform API

Complete loan management platform supporting personal, home, auto, and SME loans with full application-to-repayment lifecycle.

## Features

- **Customer Management**: Register, update, and manage customer profiles with KYC status tracking
- **Loan Applications**: Submit and process loan applications for personal, home, auto, and SME loans
- **Loan Processing**: Approve/reject applications with credit scoring and interest rate assignment
- **Disbursement**: Disburse approved loans with automatic EMI schedule generation
- **Repayment Tracking**: Track EMI payments, handle overdue detection, and late fee calculation
- **Dashboard**: Real-time statistics and analytics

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
- `GET /api/v1/customers` - List all customers (with search, filtering, pagination)
- `POST /api/v1/customers` - Register a new customer
- `GET /api/v1/customers/{customer_id}` - Get customer by ID
- `PUT /api/v1/customers/{customer_id}` - Update customer details
- `DELETE /api/v1/customers/{customer_id}` - Delete a customer

### Loan Applications
- `GET /api/v1/loan-applications` - List all loan applications
- `POST /api/v1/loan-applications` - Submit a new loan application
- `GET /api/v1/loan-applications/{application_id}` - Get loan application by ID
- `PUT /api/v1/loan-applications/{application_id}` - Update loan application
- `DELETE /api/v1/loan-applications/{application_id}` - Delete a loan application
- `POST /api/v1/loan-applications/{application_id}/approve` - Approve a loan application
- `POST /api/v1/loan-applications/{application_id}/reject` - Reject a loan application

### Loans
- `GET /api/v1/loans` - List all active loans
- `GET /api/v1/loans/{loan_id}` - Get loan by ID
- `POST /api/v1/loans/{loan_id}/disburse` - Disburse an approved loan

### Repayments
- `GET /api/v1/repayments` - List all repayments
- `GET /api/v1/repayments/{repayment_id}` - Get repayment by ID
- `POST /api/v1/repayments/{repayment_id}/record-payment` - Record a payment

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Loan Types and Limits

| Loan Type | Amount Range | Tenure Range | Interest Rate |
|-----------|--------------|--------------|---------------|
| Personal  | ₹10K - ₹50L  | 6-60 months  | 12-24%        |
| Home      | ₹5L - ₹5Cr   | 12-360 months| 7-12%         |
| Auto      | ₹1L - ₹1Cr   | 12-84 months | 8-15%         |
| SME       | ₹5L - ₹10Cr  | 12-120 months| 10-18%        |

## Sample Data

The application comes pre-loaded with sample data including:
- 4 customers with various KYC statuses
- Multiple loan applications in different stages
- 1 fully disbursed loan with repayment schedule
- 1 approved loan pending disbursement
- 1 rejected application

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`