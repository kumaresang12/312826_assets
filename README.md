# Invoice Workflow API

API for invoice workflow application covering manual upload, validation, approvals, payments, and archival controls.

## Features

- **Invoice Management**: Create, update, delete, and list invoices with filtering and pagination
- **Invoice Workflow**: Validate, approve, reject, and process payments for invoices
- **Supplier Management**: CRUD operations for suppliers with bank account verification
- **Payment Tracking**: View payment records with settlement confirmations
- **Approval Rules**: Configure amount-based approval hierarchies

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

The API will be available at `http://localhost:8000`.

### Docker

1. Build the image:
```bash
docker build -t invoice-workflow-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 invoice-workflow-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Health check endpoint

### Invoices
- `GET /api/v1/invoices` - List all invoices (with filtering, sorting, pagination)
- `POST /api/v1/invoices` - Create a new invoice
- `GET /api/v1/invoices/{invoice_id}` - Get invoice details
- `PUT /api/v1/invoices/{invoice_id}` - Update an invoice
- `DELETE /api/v1/invoices/{invoice_id}` - Delete an invoice
- `POST /api/v1/invoices/{invoice_id}/validate` - Trigger bank account validation
- `POST /api/v1/invoices/{invoice_id}/approve` - Approve an invoice
- `POST /api/v1/invoices/{invoice_id}/reject` - Reject an invoice
- `POST /api/v1/invoices/{invoice_id}/pay` - Process virtual card payment

### Suppliers
- `GET /api/v1/suppliers` - List all suppliers
- `POST /api/v1/suppliers` - Create a new supplier
- `GET /api/v1/suppliers/{supplier_id}` - Get supplier details
- `PUT /api/v1/suppliers/{supplier_id}` - Update a supplier
- `DELETE /api/v1/suppliers/{supplier_id}` - Delete a supplier
- `POST /api/v1/suppliers/{supplier_id}/verify` - Verify supplier bank account

### Payments
- `GET /api/v1/payments` - List all payments
- `GET /api/v1/payments/{payment_id}` - Get payment details

### Approval Rules
- `GET /api/v1/approval-rules` - List all approval rules
- `POST /api/v1/approval-rules` - Create an approval rule
- `GET /api/v1/approval-rules/{rule_id}` - Get approval rule details
- `PUT /api/v1/approval-rules/{rule_id}` - Update an approval rule
- `DELETE /api/v1/approval-rules/{rule_id}` - Delete an approval rule

## Invoice Status Flow

```
pending_validation → pending_approval → approved → paid → archived
                                    ↘ rejected
```

- **pending_validation**: Initial status, invoice can be edited/deleted
- **pending_approval**: Waiting for approval, supplier bank verified
- **approved**: Ready for payment
- **rejected**: Declined with reason
- **paid**: Payment processed
- **archived**: Archived for records

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Sample Data

The application is seeded with sample data on startup including:
- 4 suppliers (3 verified, 1 unverified)
- 5 invoices in various statuses
- 4 approval rules for different amount thresholds
- 1 completed payment record