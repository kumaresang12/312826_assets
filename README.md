# Agent Pipeline Workflow API

API for invoice, complaint, and supply chain approval workflows with threshold-based autonomy.

## Features

- **Invoice Processing**: OCR extraction, validation, 3-way matching, threshold-based approvals
- **Complaint Management**: Sentiment analysis, intent classification, SLA tracking
- **Supply Chain**: Shipment tracking, inventory management, automated reordering
- **Approval Workflows**: Autonomous, manager, director, and executive tiers
- **Audit Logging**: Complete trail of all actions
- **Integrations**: Configurable external system connections

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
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
- OpenAPI JSON: `http://localhost:8000/openapi.json`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Invoices
- `GET /api/v1/invoices` - List invoices
- `POST /api/v1/invoices` - Create invoice
- `GET /api/v1/invoices/{id}` - Get invoice
- `PUT /api/v1/invoices/{id}` - Update invoice
- `DELETE /api/v1/invoices/{id}` - Delete invoice
- `POST /api/v1/invoices/{id}/process` - Process invoice
- `POST /api/v1/invoices/{id}/approve` - Approve invoice
- `POST /api/v1/invoices/{id}/reject` - Reject invoice
- `POST /api/v1/invoices/{id}/escalate` - Escalate invoice

### Vendors
- `GET /api/v1/vendors` - List vendors
- `POST /api/v1/vendors` - Create vendor
- `GET /api/v1/vendors/{id}` - Get vendor
- `PUT /api/v1/vendors/{id}` - Update vendor
- `DELETE /api/v1/vendors/{id}` - Delete vendor

### Purchase Orders
- `GET /api/v1/purchase-orders` - List purchase orders
- `POST /api/v1/purchase-orders` - Create purchase order
- `GET /api/v1/purchase-orders/{id}` - Get purchase order
- `PUT /api/v1/purchase-orders/{id}` - Update purchase order
- `DELETE /api/v1/purchase-orders/{id}` - Delete purchase order

### Complaints
- `GET /api/v1/complaints` - List complaints
- `POST /api/v1/complaints` - Create complaint
- `GET /api/v1/complaints/{id}` - Get complaint
- `PUT /api/v1/complaints/{id}` - Update complaint
- `DELETE /api/v1/complaints/{id}` - Delete complaint
- `POST /api/v1/complaints/{id}/analyze` - Analyze complaint
- `POST /api/v1/complaints/{id}/resolve` - Resolve complaint
- `POST /api/v1/complaints/{id}/escalate` - Escalate complaint

### Customers
- `GET /api/v1/customers` - List customers
- `POST /api/v1/customers` - Create customer
- `GET /api/v1/customers/{id}` - Get customer
- `PUT /api/v1/customers/{id}` - Update customer
- `DELETE /api/v1/customers/{id}` - Delete customer

### Supply Chain Events
- `GET /api/v1/supply-chain-events` - List events
- `POST /api/v1/supply-chain-events` - Create event
- `GET /api/v1/supply-chain-events/{id}` - Get event
- `PUT /api/v1/supply-chain-events/{id}` - Update event
- `DELETE /api/v1/supply-chain-events/{id}` - Delete event

### Shipments
- `GET /api/v1/shipments` - List shipments
- `POST /api/v1/shipments` - Create shipment
- `GET /api/v1/shipments/{id}` - Get shipment
- `PUT /api/v1/shipments/{id}` - Update shipment
- `DELETE /api/v1/shipments/{id}` - Delete shipment

### Inventory Items
- `GET /api/v1/inventory-items` - List items
- `POST /api/v1/inventory-items` - Create item
- `GET /api/v1/inventory-items/{id}` - Get item
- `PUT /api/v1/inventory-items/{id}` - Update item
- `DELETE /api/v1/inventory-items/{id}` - Delete item

### Reorder Requests
- `GET /api/v1/reorder-requests` - List requests
- `POST /api/v1/reorder-requests` - Create request
- `GET /api/v1/reorder-requests/{id}` - Get request
- `PUT /api/v1/reorder-requests/{id}` - Update request
- `DELETE /api/v1/reorder-requests/{id}` - Delete request
- `POST /api/v1/reorder-requests/{id}/approve` - Approve request
- `POST /api/v1/reorder-requests/{id}/reject` - Reject request

### Suppliers
- `GET /api/v1/suppliers` - List suppliers
- `POST /api/v1/suppliers` - Create supplier
- `GET /api/v1/suppliers/{id}` - Get supplier
- `PUT /api/v1/suppliers/{id}` - Update supplier
- `DELETE /api/v1/suppliers/{id}` - Delete supplier

### Pipeline Executions
- `GET /api/v1/pipeline-executions` - List executions
- `GET /api/v1/pipeline-executions/{id}` - Get execution
- `POST /api/v1/pipeline-executions/{id}/cancel` - Cancel execution

### Approval Queue
- `GET /api/v1/approval-queue` - List pending approvals

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs
- `GET /api/v1/audit-logs/{id}` - Get audit log

### Prompt Templates
- `GET /api/v1/prompt-templates` - List templates
- `POST /api/v1/prompt-templates` - Create template
- `GET /api/v1/prompt-templates/{id}` - Get template
- `PUT /api/v1/prompt-templates/{id}` - Update template
- `DELETE /api/v1/prompt-templates/{id}` - Delete template

### Escalation Rules
- `GET /api/v1/escalation-rules` - List rules
- `POST /api/v1/escalation-rules` - Create rule
- `GET /api/v1/escalation-rules/{id}` - Get rule
- `PUT /api/v1/escalation-rules/{id}` - Update rule
- `DELETE /api/v1/escalation-rules/{id}` - Delete rule

### Dashboard
- `GET /api/v1/dashboard/metrics` - Get dashboard metrics

### Integrations
- `GET /api/v1/integrations` - List integrations
- `POST /api/v1/integrations` - Create integration
- `GET /api/v1/integrations/{id}` - Get integration
- `PUT /api/v1/integrations/{id}` - Update integration
- `DELETE /api/v1/integrations/{id}` - Delete integration
- `POST /api/v1/integrations/{id}/test` - Test integration

## Approval Thresholds

### Invoice Approvals
| Amount Range | Tier | SLA |
|--------------|------|-----|
| ≤ $5,000 | Autonomous | 1 hour |
| $5,001 - $25,000 | Manager | 4 hours |
| $25,001 - $100,000 | Director | 8 hours |
| > $100,000 | Executive | 24 hours |

### Complaint Approvals
| Impact Amount | Tier | SLA |
|---------------|------|-----|
| < $500 | Autonomous | 1 hour |
| $500 - $5,000 | Manager | 4 hours |
| $5,000 - $25,000 | Director | 2 hours |
| > $25,000 or Legal/Safety | Executive | 1 hour |

### Reorder Request Approvals
| Total Cost | Tier | SLA |
|------------|------|-----|
| ≤ $10,000 | Autonomous | 1 hour |
| $10,001 - $50,000 | Manager | 2 hours |
| > $50,000 | Director | 4 hours |

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path for all routes | (empty) |

## License

MIT