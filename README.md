# Support Ticket Management API

A FastAPI-based support ticket management system with customers, agents, and SLA tracking.

## Features

- **Ticket Management**: Create, update, assign, and track support tickets
- **Customer Management**: Manage customer accounts with tier-based SLAs
- **Agent Management**: Handle support agents and workload tracking
- **SLA Tracking**: Automatic priority calculation and breach monitoring
- **Filtering & Search**: Advanced filtering and full-text search capabilities

## Quick Start

### Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the server:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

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

- OpenAPI/Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- Health Check: `http://localhost:8000/api/v1/health`

## API Endpoints

### Tickets
- `GET /api/v1/tickets` - List tickets with filtering and pagination
- `POST /api/v1/tickets` - Create new ticket
- `GET /api/v1/tickets/{id}` - Get ticket by ID
- `PUT /api/v1/tickets/{id}` - Update ticket
- `POST /api/v1/tickets/{id}/assign` - Assign ticket to agent

### Customers
- `GET /api/v1/customers` - List customers with filtering
- `POST /api/v1/customers` - Create new customer
- `GET /api/v1/customers/{id}` - Get customer by ID  
- `PUT /api/v1/customers/{id}` - Update customer

### Agents
- `GET /api/v1/agents` - List agents with filtering
- `POST /api/v1/agents` - Create new agent
- `GET /api/v1/agents/{id}` - Get agent by ID
- `PUT /api/v1/agents/{id}` - Update agent

## Business Rules

### Priority Calculation
Tickets are automatically assigned priority based on:
- **Severity** (low, medium, high, critical)  
- **Impact** (low, medium, high, critical)
- **Customer Tier** (bronze, silver, gold, platinum)

Priority Matrix:
- **P1**: Critical severity OR impact, or high+high with premium tiers
- **P2**: High+medium combinations, or tier upgrades  
- **P3**: Medium combinations
- **P4**: Low+low combinations

### SLA Management
SLA breach times by priority and tier:
- **P1**: 1hr (Platinum), 2hr (Gold), 4hr (Silver/Bronze)
- **P2**: 4hr/8hr/12hr/24hr by tier
- **P3**: 24hr/48hr/72hr/120hr by tier  
- **P4**: 120hr (all tiers)

### Status Workflow
Valid status transitions:
```
new → assigned → in_progress → (pending_customer|escalated) → resolved → closed
```

## Sample Data

The application seeds with sample customers, agents, and tickets on startup for testing.

## Architecture

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: Dictionary-based data persistence
- **Type Safety**: Full Python type hints throughout