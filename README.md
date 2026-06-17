# Loan Management Platform API

API for managing loan applications, approvals, and repayments.

## Features

- **Customer Management**: Create, update, and manage customer profiles with KYC status tracking
- **Loan Applications**: Full lifecycle management from draft to disbursement
- **Repayment Tracking**: Schedule and record loan repayments
- **Dashboard Analytics**: Real-time statistics and insights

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
- `GET /api/v1/health` - Service health status

### Customers
- `GET /api/v1/customers` - List all customers
- `POST /api/v1/customers` - Create a new customer
- `GET /api/v1/customers/{id}` - Get customer by ID
- `PUT /api/v1/customers/{id}` - Update customer
- `DELETE /api/v1/customers/{id}` - Delete customer

### Loan Applications
- `GET /api/v1/loan-applications` - List all applications
- `POST /api/v1/loan-applications` - Create new application
- `GET /api/v1/loan-applications/{id}` - Get application by ID
- `PUT /api/v1/loan-applications/{id}` - Update application
- `DELETE /api/v1/loan-applications/{id}` - Delete application
- `POST /api/v1/loan-applications/{id}/submit` - Submit for review
- `POST /api/v1/loan-applications/{id}/approve` - Approve application
- `POST /api/v1/loan-applications/{id}/reject` - Reject application

### Repayments
- `GET /api/v1/repayments` - List all repayments
- `POST /api/v1/repayments` - Create repayment entry
- `GET /api/v1/repayments/{id}` - Get repayment by ID
- `PUT /api/v1/repayments/{id}` - Update repayment
- `DELETE /api/v1/repayments/{id}` - Delete repayment
- `POST /api/v1/repayments/{id}/record-payment` - Record a payment

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses in-memory storage. Data will be reset when the application restarts. Sample data is automatically seeded on startup.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |