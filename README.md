# Support Ticket Management API

API for ticket logging, assignment, tracking, resolution, and closure notifications.

## Features

- **Ticket Management**: Create, update, assign, and track support tickets
- **Agent Management**: Manage support agents with tier-based queue limits
- **Category Management**: Hierarchical categories for ticket organization
- **Customer Management**: Track customers with basic/premium tiers
- **SLA Tracking**: Automatic SLA calculation based on priority and customer tier
- **Dashboard Statistics**: Real-time metrics and reporting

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

3. Access the API at http://localhost:8000

### Docker

1. Build the image:
```bash
docker build -t support-ticket-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 support-ticket-api
```

## API Documentation

Once running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Tickets
- `GET /api/v1/tickets` - List tickets with filtering and pagination
- `POST /api/v1/tickets` - Create a new ticket
- `GET /api/v1/tickets/{ticket_id}` - Get ticket details
- `PUT /api/v1/tickets/{ticket_id}` - Update a ticket
- `DELETE /api/v1/tickets/{ticket_id}` - Delete a ticket
- `POST /api/v1/tickets/{ticket_id}/assign` - Assign ticket to agent
- `PATCH /api/v1/tickets/{ticket_id}/status` - Update ticket status

### Comments
- `GET /api/v1/tickets/{ticket_id}/comments` - List ticket comments
- `POST /api/v1/tickets/{ticket_id}/comments` - Add a comment

### Agents
- `GET /api/v1/agents` - List agents
- `POST /api/v1/agents` - Create an agent
- `GET /api/v1/agents/{agent_id}` - Get agent details
- `PUT /api/v1/agents/{agent_id}` - Update an agent
- `DELETE /api/v1/agents/{agent_id}` - Delete an agent

### Categories
- `GET /api/v1/categories` - List categories
- `POST /api/v1/categories` - Create a category
- `GET /api/v1/categories/{category_id}` - Get category details
- `PUT /api/v1/categories/{category_id}` - Update a category
- `DELETE /api/v1/categories/{category_id}` - Delete a category

### Customers
- `GET /api/v1/customers` - List customers
- `POST /api/v1/customers` - Create a customer
- `GET /api/v1/customers/{customer_id}` - Get customer details
- `PUT /api/v1/customers/{customer_id}` - Update a customer
- `DELETE /api/v1/customers/{customer_id}` - Delete a customer

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Business Rules

### Status Transitions
- `new` → `open`
- `open` → `in_progress`
- `in_progress` → `waiting_on_customer`, `escalated`, `resolved`
- `waiting_on_customer` → `in_progress`
- `escalated` → `resolved`
- `resolved` → `closed`, `open` (reopen)

### SLA Times
- P1: 4 hours
- P2: 8 hours
- P3: 24 hours
- P4: 72 hours
- Premium customers get 25% reduction

### Agent Queue Limits
- T1: 10 tickets
- T2: 8 tickets
- T3: 6 tickets

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes