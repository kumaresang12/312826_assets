# Procurement Intake & Management API

API for managing the procurement lifecycle including purchase requests, approvals, vendors, and purchase orders.

## Features

- **Purchase Requests**: Create, submit, approve, and reject purchase requests
- **Vendors**: Manage vendor information with compliance tiers
- **Purchase Orders**: Generate POs from approved requests, track through delivery
- **Cost Centers**: Budget tracking and allocation

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Clone the repository
2. Install dependencies:

```bash
pip install -r requirements.txt
```

3. Run the application:

```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Using Docker

Build and run with Docker:

```bash
docker build -t procurement-api .
docker run -p 8000:8000 procurement-api
```

## API Documentation

Once running, access the interactive API documentation at:

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Purchase Requests
- `GET /api/v1/purchase-requests` - List all purchase requests
- `POST /api/v1/purchase-requests` - Create a new purchase request
- `GET /api/v1/purchase-requests/{id}` - Get purchase request by ID
- `PUT /api/v1/purchase-requests/{id}` - Update a purchase request
- `DELETE /api/v1/purchase-requests/{id}` - Delete a purchase request
- `POST /api/v1/purchase-requests/{id}/submit` - Submit for approval
- `POST /api/v1/purchase-requests/{id}/approve` - Approve request
- `POST /api/v1/purchase-requests/{id}/reject` - Reject request

### Vendors
- `GET /api/v1/vendors` - List all vendors
- `POST /api/v1/vendors` - Create a new vendor
- `GET /api/v1/vendors/{id}` - Get vendor by ID
- `PUT /api/v1/vendors/{id}` - Update a vendor
- `DELETE /api/v1/vendors/{id}` - Delete a vendor

### Purchase Orders
- `GET /api/v1/purchase-orders` - List all purchase orders
- `POST /api/v1/purchase-orders` - Create a new purchase order
- `GET /api/v1/purchase-orders/{id}` - Get purchase order by ID
- `PUT /api/v1/purchase-orders/{id}` - Update a purchase order
- `DELETE /api/v1/purchase-orders/{id}` - Delete a purchase order
- `POST /api/v1/purchase-orders/{id}/issue` - Issue to vendor
- `POST /api/v1/purchase-orders/{id}/acknowledge` - Record acknowledgment
- `POST /api/v1/purchase-orders/{id}/receive` - Record goods receipt

### Cost Centers
- `GET /api/v1/cost-centers` - List all cost centers
- `POST /api/v1/cost-centers` - Create a new cost center
- `GET /api/v1/cost-centers/{id}` - Get cost center by ID
- `PUT /api/v1/cost-centers/{id}` - Update a cost center
- `DELETE /api/v1/cost-centers/{id}` - Delete a cost center

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |

## Sample Data

The application comes pre-seeded with sample data including:

- 4 Cost Centers (IT Operations, Marketing, Operations, HR)
- 4 Vendors (Tech Solutions, Office Supplies, Cloud Services, Marketing Partners)
- 4 Purchase Requests in various statuses
- 2 Purchase Orders

## Workflow

1. **Create Cost Center** - Define budget allocations
2. **Create Vendor** - Register suppliers (activate them for use)
3. **Create Purchase Request** - Submit procurement needs with line items
4. **Submit for Approval** - Move PR from DRAFT to PENDING_APPROVAL
5. **Approve/Reject** - Manager reviews and acts on request
6. **Create Purchase Order** - Generate PO from approved PR
7. **Issue PO** - Send to vendor
8. **Acknowledge** - Record vendor acknowledgment
9. **Receive Goods** - Record delivery completion