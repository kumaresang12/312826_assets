# Loan Management System API

API for managing loan applications, customers, and EMI tracking.

## Features

- **Customer Management**: Create, update, and manage customer profiles with KYC verification
- **Loan Applications**: Full loan lifecycle from draft to disbursement
- **EMI Payments**: Track and record EMI payments with late fee calculation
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
docker build -t loan-management-system .
```

2. Run the container:
```bash
docker run -p 8000:8000 loan-management-system
```

## API Documentation

Once running, access:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Customers
- `GET /api/v1/customers` - List customers with filtering and pagination
- `POST /api/v1/customers` - Create a new customer
- `GET /api/v1/customers/{customer_id}` - Get customer by ID
- `PUT /api/v1/customers/{customer_id}` - Update customer
- `DELETE /api/v1/customers/{customer_id}` - Delete customer
- `POST /api/v1/customers/{customer_id}/verify-kyc` - Update KYC status

### Loan Applications
- `GET /api/v1/loan-applications` - List loan applications
- `POST /api/v1/loan-applications` - Create loan application
- `GET /api/v1/loan-applications/{application_id}` - Get application by ID
- `PUT /api/v1/loan-applications/{application_id}` - Update application
- `DELETE /api/v1/loan-applications/{application_id}` - Delete application
- `POST /api/v1/loan-applications/{application_id}/submit` - Submit for review
- `POST /api/v1/loan-applications/{application_id}/approve` - Approve application
- `POST /api/v1/loan-applications/{application_id}/reject` - Reject application
- `POST /api/v1/loan-applications/{application_id}/generate-emi-schedule` - Generate EMI schedule

### EMI Payments
- `GET /api/v1/emi-payments` - List EMI payments
- `POST /api/v1/emi-payments` - Create EMI payment
- `GET /api/v1/emi-payments/{payment_id}` - Get payment by ID
- `PUT /api/v1/emi-payments/{payment_id}` - Update payment
- `DELETE /api/v1/emi-payments/{payment_id}` - Delete payment
- `POST /api/v1/emi-payments/{payment_id}/record-payment` - Record payment received

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Data Models

### Customer
- Full name, email, phone, PAN number, Aadhaar
- Address details (city, state, pincode)
- Employment information
- KYC status (pending, verified, rejected)

### Loan Application
- Loan types: personal, home, auto, sme
- Status workflow: draft → submitted → under_review → approved/rejected → disbursed
- Collateral support for secured loans
- EMI calculation using reducing balance method

### EMI Payment
- Principal and interest breakdown
- Payment status tracking (pending, paid, overdue, partially_paid)
- Late fee calculation (2% per month, max 24%)

## Sample Data

The application starts with pre-seeded sample data including:
- 4 customers with various KYC statuses
- Multiple loan applications in different stages
- Generated EMI schedules for approved loans