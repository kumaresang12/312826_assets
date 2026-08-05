# Support Ticket Management Portal API

API for managing support tickets with supervisor approval workflow.

## Features

- **Ticket Management**: Create, update, delete, and track support tickets
- **Priority-based Workflow**: Automatic priority calculation based on severity and category
- **Supervisor Approval**: High-priority tickets require supervisor review before assignment
- **Agent Management**: Manage support agents and supervisors
- **Product Management**: Track products and their modules
- **SLA Tracking**: Monitor first response and resolution times with SLA breach detection
- **Dashboard Statistics**: Real-time metrics and analytics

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

### Using Docker

1. Build the image:
```bash
docker build -t support-ticket-portal .
```

2. Run the container:
```bash
docker run -p 8000:8000 support-ticket-portal
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Tickets
- `GET /api/v1/tickets` - List tickets with filtering and pagination
- `POST /api/v1/tickets` - Create a new ticket
- `GET /api/v1/tickets/{ticket_id}` - Get ticket details
- `PUT /api/v1/tickets/{ticket_id}` - Update a ticket
- `DELETE /api/v1/tickets/{ticket_id}` - Delete a ticket
- `POST /api/v1/tickets/{ticket_id}/assign` - Assign ticket to agent
- `POST /api/v1/tickets/{ticket_id}/transition` - Transition ticket status

### Comments
- `GET /api/v1/tickets/{ticket_id}/comments` - List ticket comments
- `POST /api/v1/tickets/{ticket_id}/comments` - Add a comment

### Supervisor Reviews
- `GET /api/v1/supervisor/reviews` - List tickets pending review
- `POST /api/v1/supervisor/reviews/{ticket_id}` - Submit review decision

### Agents
- `GET /api/v1/agents` - List agents
- `POST /api/v1/agents` - Create an agent
- `GET /api/v1/agents/{agent_id}` - Get agent details
- `PUT /api/v1/agents/{agent_id}` - Update an agent
- `DELETE /api/v1/agents/{agent_id}` - Delete an agent

### Products
- `GET /api/v1/products` - List products
- `POST /api/v1/products` - Create a product
- `GET /api/v1/products/{product_id}` - Get product details
- `PUT /api/v1/products/{product_id}` - Update a product
- `DELETE /api/v1/products/{product_id}` - Delete a product

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Priority Calculation

Tickets are automatically assigned a priority score (10-100) based on:

| Severity | Technical Issue / Security | Performance | Feature Request / Billing / Integration | Other |
|----------|---------------------------|-------------|----------------------------------------|-------|
| Critical | 100 (P1-A) | 95 (P1-B) | 90 (P1-B) | 85 (P1-B) |
| High | 70 (P2-A) | 65 (P2-A) | 60 (P2-B) | 55 (P2-B) |
| Medium | 50 (P3-A) | 45 (P3-A) | 40 (P3-B) | 35 (P3-B) |
| Low | 20 (P4) | 18 (P4) | 15 (P4) | 10 (P4) |

Tickets with priority score >= 70 require supervisor approval before agent assignment.

## SLA Hours

| Priority | First Response | Resolution |
|----------|---------------|------------|
| P1-A | 0.5 hours | 4 hours |
| P1-B | 1 hour | 8 hours |
| P2-A | 2 hours | 24 hours |
| P2-B | 4 hours | 48 hours |
| P3-A | 8 hours | 72 hours |
| P3-B | 16 hours | 120 hours |
| P4 | 24 hours | 168 hours |

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)