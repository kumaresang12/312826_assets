# Vendor Onboarding System API

API for vendor intake, compliance, approval workflows, and ERP integration.

## Features

- **Vendor Management**: Create, update, and manage vendor applications
- **Document Management**: Upload and verify compliance documents
- **Approval Workflows**: Multi-stage approval process with VP and Compliance Officer roles
- **Audit Logging**: Complete audit trail with integrity verification
- **Dashboard**: Real-time statistics and activity monitoring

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
docker build -t vendor-onboarding-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 vendor-onboarding-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Vendors
- `GET /api/v1/vendors` - List vendors with filtering and pagination
- `POST /api/v1/vendors` - Create new vendor application
- `GET /api/v1/vendors/{vendor_id}` - Get vendor details
- `PUT /api/v1/vendors/{vendor_id}` - Update vendor information
- `DELETE /api/v1/vendors/{vendor_id}` - Delete vendor (DRAFT only)
- `POST /api/v1/vendors/{vendor_id}/submit` - Submit for review

### Documents
- `GET /api/v1/documents` - List documents with filtering
- `POST /api/v1/documents` - Upload new document
- `GET /api/v1/documents/{document_id}` - Get document details
- `PUT /api/v1/documents/{document_id}` - Update document status
- `DELETE /api/v1/documents/{document_id}` - Delete document

### Approvals
- `GET /api/v1/approvals` - List approval tasks
- `GET /api/v1/approvals/{approval_id}` - Get approval details
- `POST /api/v1/approvals/{approval_id}/decide` - Approve or reject

### Audit Logs
- `GET /api/v1/audit-logs` - List audit log entries

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Business Rules

### Risk Tiers and Document Requirements
- **HIGH**: W9, Business License, Insurance Certificate, Bank Verification, Compliance Certificate
- **MEDIUM**: W9, Business License, Insurance Certificate
- **LOW**: W9, Business License

### Approval Routing
- **HIGH risk**: VP Procurement + Compliance Officer
- **MEDIUM/LOW risk**: VP Procurement only

### Status Workflow
1. DRAFT → PENDING_REVIEW (on submit)
2. PENDING_REVIEW → PENDING_APPROVAL (when reviewed)
3. PENDING_APPROVAL → APPROVED/REJECTED (on decision)
4. APPROVED → BLOCKED (if issues arise)

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes

## Sample Data

The application seeds itself with sample vendors and documents on startup for demonstration purposes.