# Loan Management Platform API

API for managing loan applications, approvals, disbursements, and repayments.

## Features

- **Customer Management**: Create, update, delete, and search customers with KYC tracking
- **Loan Applications**: Full lifecycle management from draft to disbursement
- **Repayment Tracking**: EMI schedule generation and payment recording
- **Dashboard Statistics**: Real-time metrics and analytics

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

## API Documentation

Once running, access:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Customers
- `GET /api/v1/customers` - List all customers with filtering and pagination
- `POST /api/v1/customers` - Create a new customer
- `GET /api/v1/customers/{customer_id}` - Get customer details
- `PUT /api/v1/customers/{customer_id}` - Update customer
- `DELETE /api/v1/customers/{customer_id}` - Delete customer

### Loan Applications
- `GET /api/v1/loan-applications` - List all loan applications
- `POST /api/v1/loan-applications` - Create a new loan application
- `GET /api/v1/loan-applications/{application_id}` - Get application details
- `PUT /api/v1/loan-applications/{application_id}` - Update application
- `DELETE /api/v1/loan-applications/{application_id}` - Delete application
- `POST /api/v1/loan-applications/{application_id}/submit` - Submit for review
- `POST /api/v1/loan-applications/{application_id}/approve` - Approve application
- `POST /api/v1/loan-applications/{application_id}/reject` - Reject application

### Repayments
- `GET /api/v1/repayments` - List all repayments
- `POST /api/v1/repayments` - Create a repayment entry
- `GET /api/v1/repayments/{repayment_id}` - Get repayment details
- `PUT /api/v1/repayments/{repayment_id}` - Update repayment
- `DELETE /api/v1/repayments/{repayment_id}` - Delete repayment
- `POST /api/v1/repayments/{repayment_id}/record-payment` - Record a payment

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Loan Types
- `personal` - Personal loans
- `home` - Home/mortgage loans
- `auto` - Vehicle loans
- `sme` - Small and medium enterprise loans

## Application Status Flow
```
draft → submitted → under_review → approved → disbursed
                                 ↘ rejected
```

## Sample Data

The application comes pre-seeded with:
- 4 sample customers (various KYC statuses)
- 4 loan applications (various statuses)
- Generated repayment schedules for approved loans