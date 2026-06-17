# Loan Management Platform API

API for managing personal, home, and auto loan applications with credit scoring, disbursement, and payment tracking.

## Features

- **Borrower Management**: Create, update, list, and delete borrowers with credit score tracking
- **Loan Applications**: Handle personal, home, and auto loan applications through the full lifecycle (draft → submitted → approved/rejected → disbursed)
- **Payment Tracking**: Schedule and process EMI payments, prepayments, and penalties
- **Dashboard**: Real-time statistics on borrowers, loans, and payment status

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`.

### Docker

```bash
# Build the image
docker build -t loan-management-platform .

# Run the container
docker run -p 8000:8000 loan-management-platform
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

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
- `GET /api/v1/loan-applications` - List all applications (with filters)
- `POST /api/v1/loan-applications` - Create new application
- `GET /api/v1/loan-applications/{id}` - Get application by ID
- `PUT /api/v1/loan-applications/{id}` - Update application (draft only)
- `DELETE /api/v1/loan-applications/{id}` - Delete application (draft only)
- `POST /api/v1/loan-applications/{id}/submit` - Submit for review
- `POST /api/v1/loan-applications/{id}/approve` - Approve application
- `POST /api/v1/loan-applications/{id}/reject` - Reject application

### Payments
- `GET /api/v1/payments` - List all payments (with filters)
- `POST /api/v1/payments` - Create payment record
- `GET /api/v1/payments/{id}` - Get payment by ID
- `PUT /api/v1/payments/{id}` - Update payment (scheduled only)
- `DELETE /api/v1/payments/{id}` - Delete payment (scheduled only)
- `POST /api/v1/payments/{id}/process` - Process a payment

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-applications` - Get recent applications
- `GET /api/v1/dashboard/upcoming-payments` - Get upcoming payments

## Loan Types and Limits

| Type | Amount Range | Term Range |
|------|--------------|------------|
| Personal | $1,000 - $50,000 | 12-84 months |
| Home | $50,000 - $1,000,000 | 60-360 months |
| Auto | $5,000 - $100,000 | 24-84 months |

## Application Status Flow

```
draft → submitted → under_review → approved → disbursed → closed
                                 ↘ rejected
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |

## Sample Data

The application comes pre-seeded with sample data including:
- 4 borrowers with varying credit scores
- 5 loan applications in different statuses
- Payment schedule for disbursed loans

This allows immediate testing without needing to create data first.