# Loan Management Platform API

API for managing loan applications, payments, and customer information.

## Features

- **Customer Management**: Create, update, and manage customer profiles with credit scoring
- **Loan Applications**: Full lifecycle management from draft to disbursement
- **Payment Processing**: Track and process loan payments with retry logic
- **Dashboard Statistics**: Real-time metrics on portfolio health

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t loan-management-api .

# Run the container
docker run -p 8000:8000 loan-management-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Customers
- `GET /api/v1/customers` - List all customers (with search, filter, pagination)
- `POST /api/v1/customers` - Create a new customer
- `GET /api/v1/customers/{id}` - Get customer by ID
- `PUT /api/v1/customers/{id}` - Update customer
- `DELETE /api/v1/customers/{id}` - Delete customer (soft delete)

### Loan Applications
- `GET /api/v1/loan-applications` - List all applications
- `POST /api/v1/loan-applications` - Create new application
- `GET /api/v1/loan-applications/{id}` - Get application by ID
- `PUT /api/v1/loan-applications/{id}` - Update application (draft only)
- `DELETE /api/v1/loan-applications/{id}` - Delete application (draft only)
- `POST /api/v1/loan-applications/{id}/submit` - Submit for review
- `POST /api/v1/loan-applications/{id}/approve` - Approve application
- `POST /api/v1/loan-applications/{id}/reject` - Reject application

### Payments
- `GET /api/v1/payments` - List all payments
- `POST /api/v1/payments` - Create payment record
- `GET /api/v1/payments/{id}` - Get payment by ID
- `PUT /api/v1/payments/{id}` - Update payment
- `POST /api/v1/payments/{id}/process` - Process payment

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Loan Types and Limits

| Loan Type | Amount Range | Term Range |
|-----------|--------------|------------|
| Personal  | $1,000 - $50,000 | 12-84 months |
| Home      | $50,000 - $1,000,000 | 60-360 months |
| Auto      | $5,000 - $100,000 | 24-84 months |

## Application Status Flow

```
draft → submitted → under_review → approved → disbursed
                              ↘ rejected
```

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`