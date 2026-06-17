# Loan Management Platform API

Full-stack loan management platform supporting personal, home, and auto loans with credit scoring, payment processing, and document management.

## Features

- **Borrower Management**: Create, update, and manage borrower profiles with credit scores
- **Loan Applications**: Support for personal, home, and auto loans with validation
- **Payment Processing**: EMI scheduling, payment tracking, and retry handling
- **Document Management**: Upload, verify, and track loan documents
- **Dashboard Statistics**: Real-time analytics and reporting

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
docker build -t loan-management-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 loan-management-api
```

## API Documentation

Once running, access:
- Interactive API docs: `http://localhost:8000/docs`
- OpenAPI spec: `http://localhost:8000/openapi.json`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Borrowers
- `GET /api/v1/borrowers` - List all borrowers (with search, filter, pagination)
- `POST /api/v1/borrowers` - Create a new borrower
- `GET /api/v1/borrowers/{id}` - Get borrower by ID
- `PUT /api/v1/borrowers/{id}` - Update borrower
- `DELETE /api/v1/borrowers/{id}` - Delete borrower

### Loan Applications
- `GET /api/v1/loan-applications` - List all applications
- `POST /api/v1/loan-applications` - Create new application
- `GET /api/v1/loan-applications/{id}` - Get application by ID
- `PUT /api/v1/loan-applications/{id}` - Update application
- `DELETE /api/v1/loan-applications/{id}` - Delete application
- `POST /api/v1/loan-applications/{id}/submit` - Submit for review
- `POST /api/v1/loan-applications/{id}/approve` - Approve application
- `POST /api/v1/loan-applications/{id}/reject` - Reject application

### Payments
- `GET /api/v1/payments` - List all payments
- `POST /api/v1/payments` - Create new payment
- `GET /api/v1/payments/{id}` - Get payment by ID
- `PUT /api/v1/payments/{id}` - Update payment
- `POST /api/v1/payments/{id}/process` - Process payment

### Documents
- `GET /api/v1/documents` - List all documents
- `POST /api/v1/documents` - Upload new document
- `GET /api/v1/documents/{id}` - Get document by ID
- `PUT /api/v1/documents/{id}` - Update document
- `DELETE /api/v1/documents/{id}` - Delete document
- `POST /api/v1/documents/{id}/verify` - Verify or reject document

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Loan Types and Limits

| Loan Type | Amount Range | Term Range |
|-----------|-------------|------------|
| Personal | $1,000 - $50,000 | 12-84 months |
| Home | $50,000 - $1,000,000 | 60-360 months |
| Auto | $5,000 - $100,000 | 24-84 months |

## Application Status Flow

```
draft → submitted → under_review → approved → disbursed
                                 ↘ rejected
```

## Payment Status Flow

```
scheduled → processing → completed
                      ↘ failed → retry_pending → processing (max 3 retries)
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |

## Sample Data

The application comes pre-seeded with sample data including:
- 4 borrowers with various credit scores
- 5 loan applications in different statuses
- Multiple documents per borrower
- Payment schedule with completed and pending payments