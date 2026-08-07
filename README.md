# Vendor Onboarding API

API for vendor intake, document management, validation, and approval workflows.

## Features

- Vendor application management with status tracking
- Document upload and validation
- Risk-based approval workflows
- Dashboard statistics

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the server:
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

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Vendors
- `GET /api/v1/vendors` - List vendors with filtering and pagination
- `POST /api/v1/vendors` - Create a new vendor application
- `GET /api/v1/vendors/{vendor_id}` - Get vendor details
- `PUT /api/v1/vendors/{vendor_id}` - Update vendor information
- `DELETE /api/v1/vendors/{vendor_id}` - Delete vendor application
- `POST /api/v1/vendors/{vendor_id}/submit` - Submit vendor for review

### Documents
- `GET /api/v1/documents` - List documents with filtering
- `POST /api/v1/documents` - Upload a new document
- `GET /api/v1/documents/{document_id}` - Get document details
- `PUT /api/v1/documents/{document_id}` - Update document metadata
- `DELETE /api/v1/documents/{document_id}` - Delete document

### Approvals
- `GET /api/v1/approvals` - List approval tasks
- `GET /api/v1/approvals/{approval_id}` - Get approval details
- `POST /api/v1/approvals/{approval_id}/decide` - Make approval decision

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes

## Data Storage

This application uses in-memory storage. Data will be reset when the server restarts. Sample data is automatically seeded on startup.