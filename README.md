# IT Procurement Workflow API

API for managing IT procurement requests, approvals, and purchase orders.

## Features

- **Procurement Requests**: Create, update, submit, and track procurement requests
- **Approval Workflow**: Multi-level approval routing based on request amount
- **Purchase Orders**: Generate and manage purchase orders for approved requests
- **Vendor Management**: Maintain vendor database with contact information
- **Dashboard**: Real-time statistics and overdue approval tracking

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
docker build -t it-procurement-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 it-procurement-api
```

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Procurement Requests
- `GET /api/v1/procurement-requests` - List all requests (with filtering, sorting, pagination)
- `POST /api/v1/procurement-requests` - Create a new request
- `GET /api/v1/procurement-requests/{id}` - Get request details
- `PUT /api/v1/procurement-requests/{id}` - Update a request (draft only)
- `DELETE /api/v1/procurement-requests/{id}` - Delete a request (draft only)
- `POST /api/v1/procurement-requests/{id}/submit` - Submit for approval

### Approvals
- `GET /api/v1/approvals` - List all approval tasks
- `GET /api/v1/approvals/{id}` - Get approval details
- `POST /api/v1/approvals/{id}/approve` - Approve a request
- `POST /api/v1/approvals/{id}/reject` - Reject a request

### Purchase Orders
- `GET /api/v1/purchase-orders` - List all purchase orders
- `POST /api/v1/purchase-orders` - Create a purchase order
- `GET /api/v1/purchase-orders/{id}` - Get PO details
- `PUT /api/v1/purchase-orders/{id}` - Update a PO (draft only)
- `POST /api/v1/purchase-orders/{id}/send` - Send PO to vendor
- `POST /api/v1/purchase-orders/{id}/receive` - Record delivery receipt

### Vendors
- `GET /api/v1/vendors` - List all vendors
- `POST /api/v1/vendors` - Create a new vendor
- `GET /api/v1/vendors/{id}` - Get vendor details
- `PUT /api/v1/vendors/{id}` - Update a vendor
- `DELETE /api/v1/vendors/{id}` - Delete a vendor (no POs)

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Approval Levels

Approval routing is based on estimated request amount:
- **< $5,000**: Manager approval (24h SLA)
- **$5,000 - $25,000**: Department Head approval (48h SLA)
- **$25,000 - $100,000**: Director approval (72h SLA)
- **> $100,000**: Executive approval (72h SLA)

## Data Storage

This application uses in-memory storage. Data will be reset when the application restarts. Sample data is automatically seeded on startup.