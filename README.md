# Agent Pipeline Workflow API

API for invoice, complaint, and supply chain approval workflows with threshold-based autonomy.

## Features

- **Invoice Processing**: OCR extraction, validation, PO matching, and approval workflows
- **Complaint Management**: Sentiment analysis, intent classification, and resolution tracking
- **Supply Chain Events**: Real-time event processing, anomaly detection, and inventory management
- **Approval Workflows**: Threshold-based routing with manager/director/executive tiers
- **Dashboard Metrics**: Real-time KPIs and SLA tracking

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
docker build -t agent-pipeline-api .

# Run the container
docker run -p 8000:8000 agent-pipeline-api
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- Health Check: `http://localhost:8000/api/v1/health`

## API Endpoints

### Invoice Workflows
- `GET /api/v1/invoices` - List invoices with filtering
- `POST /api/v1/invoices` - Create invoice
- `GET /api/v1/invoices/{id}` - Get invoice details
- `PUT /api/v1/invoices/{id}` - Update invoice
- `DELETE /api/v1/invoices/{id}` - Delete invoice
- `POST /api/v1/invoices/{id}/process` - Trigger OCR pipeline
- `POST /api/v1/invoices/{id}/approve` - Approve invoice
- `POST /api/v1/invoices/{id}/reject` - Reject invoice

### Complaint Workflows
- `GET /api/v1/complaints` - List complaints
- `POST /api/v1/complaints` - Create complaint
- `POST /api/v1/complaints/{id}/analyze` - Trigger sentiment analysis
- `POST /api/v1/complaints/{id}/resolve` - Resolve complaint
- `POST /api/v1/complaints/{id}/escalate` - Escalate complaint

### Supply Chain
- `GET /api/v1/supply-chain-events` - List events
- `POST /api/v1/supply-chain-events` - Create event
- `GET /api/v1/shipments` - List shipments
- `GET /api/v1/inventory-items` - List inventory
- `POST /api/v1/inventory-items/{id}/reorder` - Trigger reorder

### Approval Management
- `GET /api/v1/approval-requests` - List pending approvals
- `POST /api/v1/approval-requests/{id}/approve` - Approve request
- `POST /api/v1/approval-requests/{id}/reject` - Reject request
- `POST /api/v1/approval-requests/{id}/escalate` - Escalate request

### Dashboard
- `GET /api/v1/dashboard/metrics` - Get dashboard metrics
- `GET /api/v1/dashboard/sla-status` - Get SLA status overview

## Approval Tiers

### Invoice Thresholds
- **Autonomous**: ≤ $5,000
- **Manager**: $5,001 - $25,000
- **Director**: $25,001 - $100,000
- **Executive**: > $100,000

### Complaint Escalation
- Based on impact amount and risk flags (legal/safety)
- Sentiment score < -0.5 triggers priority escalation

### Reorder Thresholds
- **Autonomous**: ≤ $10,000
- **Manager**: $10,001 - $50,000
- **Director**: > $50,000

## Data Storage

This application uses an in-memory data store. Data persists only for the lifetime of the application process. On startup, sample data is automatically seeded.

## Environment Variables

- `APP_BASE_PATH` - Optional base path for reverse proxy setups