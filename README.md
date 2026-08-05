# Support Ticket Management API

API for ticket logging, categorization, assignment, tracking, and resolution.

## Features

- **Ticket Management**: Create, update, delete, and track support tickets
- **Agent Management**: Manage support agents across different tiers and teams
- **Ticket Assignment**: Assign tickets to agents with capacity checks
- **Escalation**: Escalate tickets to higher support tiers
- **Comments**: Add internal and customer-facing comments to tickets
- **Dashboard**: View real-time statistics and SLA tracking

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
docker build -t support-ticket-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 support-ticket-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Tickets
- `GET /api/v1/tickets` - List all tickets with filtering and pagination
- `POST /api/v1/tickets` - Create a new ticket
- `GET /api/v1/tickets/{ticket_id}` - Get ticket by ID
- `PUT /api/v1/tickets/{ticket_id}` - Update a ticket
- `DELETE /api/v1/tickets/{ticket_id}` - Delete a ticket
- `POST /api/v1/tickets/{ticket_id}/assign` - Assign ticket to an agent
- `POST /api/v1/tickets/{ticket_id}/escalate` - Escalate ticket
- `POST /api/v1/tickets/{ticket_id}/resolve` - Resolve a ticket

### Comments
- `GET /api/v1/tickets/{ticket_id}/comments` - List ticket comments
- `POST /api/v1/tickets/{ticket_id}/comments` - Add a comment

### Agents
- `GET /api/v1/agents` - List all agents with filtering
- `POST /api/v1/agents` - Create a new agent
- `GET /api/v1/agents/{agent_id}` - Get agent by ID
- `PUT /api/v1/agents/{agent_id}` - Update an agent
- `DELETE /api/v1/agents/{agent_id}` - Delete an agent

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Data Model

### Ticket
- Supports multiple channels: email, web_portal, live_chat, phone, slack, api
- Status workflow: new → assigned → in_progress → resolved → closed
- Priority levels: p1 (critical), p2 (high), p3 (medium), p4 (low)
- Support tiers: l1, l2, l3
- Categories: technical_issues, account_billing, access_security, feature_requests, how_to_training, data_content, outage_incident

### Agent
- Tiers: l1, l2, l3
- Teams: general_support, technical, billing, security, data_ops, product
- Configurable max ticket capacity
- Skills tracking

## SLA Configuration

| Priority | Response Time | Resolution Time |
|----------|---------------|-----------------|
| P1       | 30 minutes    | 4 hours         |
| P2       | 2 hours       | 24 hours        |
| P3       | 8 hours       | 72 hours        |
| P4       | 24 hours      | 240 hours       |

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`