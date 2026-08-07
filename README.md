# Billing Management System API

API for billing calculation, invoice management, payment reconciliation, and tenant management.

## Features

- **Tenant Management**: Create, update, and manage tenants with billing information
- **Invoice Management**: Create invoices, submit for approval, approve/reject workflow
- **Payment Processing**: Record payments and reconcile with invoices
- **Dashboard**: Summary statistics and quick views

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
docker build -t billing-management-system .
```

2. Run the container:
```bash
docker run -p 8000:8000 billing-management-system
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Tenants
- `GET /api/v1/tenants` - List all tenants
- `POST /api/v1/tenants` - Create a new tenant
- `GET /api/v1/tenants/{tenant_id}` - Get tenant by ID
- `PUT /api/v1/tenants/{tenant_id}` - Update tenant
- `DELETE /api/v1/tenants/{tenant_id}` - Delete tenant

### Invoices
- `GET /api/v1/invoices` - List all invoices
- `POST /api/v1/invoices` - Create a new invoice
- `GET /api/v1/invoices/{invoice_id}` - Get invoice by ID
- `PUT /api/v1/invoices/{invoice_id}` - Update invoice
- `DELETE /api/v1/invoices/{invoice_id}` - Delete invoice (DRAFT only)
- `POST /api/v1/invoices/{invoice_id}/submit` - Submit for approval
- `POST /api/v1/invoices/{invoice_id}/approve` - Approve invoice
- `POST /api/v1/invoices/{invoice_id}/reject` - Reject invoice

### Payments
- `GET /api/v1/payments` - List all payments
- `POST /api/v1/payments` - Record a new payment
- `GET /api/v1/payments/{payment_id}` - Get payment by ID
- `PUT /api/v1/payments/{payment_id}` - Update payment
- `DELETE /api/v1/payments/{payment_id}` - Delete payment (RECEIVED only)
- `POST /api/v1/payments/{payment_id}/reconcile` - Reconcile payment to invoice

### Dashboard
- `GET /api/v1/dashboard/summary` - Get summary statistics
- `GET /api/v1/dashboard/recent-invoices` - Get recent invoices
- `GET /api/v1/dashboard/pending-approvals` - Get pending approvals

## Invoice Workflow

1. **DRAFT** - Initial state, can be edited or deleted
2. **SUBMITTED** - Waiting for approval
3. **APPROVED/ISSUED** - Invoice number generated, ready for payment
4. **PARTIALLY_PAID** - Some payment received
5. **PAID** - Fully paid
6. **CANCELLED** - Invoice cancelled
7. **REJECTED** - Rejected, returns to DRAFT for correction

## Business Rules

- Maker-checker: Approver must be different from submitter
- Only DRAFT invoices can be deleted
- Only RECEIVED payments can be deleted or updated
- Payments can only be reconciled to ISSUED or PARTIALLY_PAID invoices
- Tenant deletion blocked if outstanding invoices exist