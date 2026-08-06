# Support Ticket Management API

A comprehensive support ticket management system with agent assignment, SLA tracking, and dashboard analytics.

## Features

- **Ticket Management**: Create, update, assign, and escalate support tickets
- **Agent Management**: Manage support agents with tier-based routing
- **SLA Tracking**: Automatic SLA breach monitoring and alerts
- **Dashboard Analytics**: Real-time statistics and performance metrics
- **Multi-tier Support**: L1, L2, L3 agent tiers with escalation workflows

## Quick Start

### Using Docker

```bash
# Build and run the container
docker build -t support-ticket-api .
docker run -p 8000:8000 support-ticket-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, visit:
- **Interactive API Docs**: http://localhost:8000/docs
- **OpenAPI Schema**: http://localhost:8000/openapi.json

## Key Endpoints

### Tickets
- `GET /api/v1/tickets` - List tickets with filtering
- `POST /api/v1/tickets` - Create new ticket
- `GET /api/v1/tickets/{id}` - Get ticket details
- `PUT /api/v1/tickets/{id}` - Update ticket
- `POST /api/v1/tickets/{id}/assign` - Assign ticket to agent
- `POST /api/v1/tickets/{id}/escalate` - Escalate ticket

### Agents
- `GET /api/v1/agents` - List agents
- `POST /api/v1/agents` - Create new agent
- `GET /api/v1/agents/{id}` - Get agent details
- `PUT /api/v1/agents/{id}` - Update agent

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/sla-status` - Get SLA breach status

## Business Rules

### SLA Targets
- **P1 (Critical)**: 15 minutes
- **P2 (High)**: 1 hour
- **P3 (Medium)**: 4 hours
- **P4 (Low)**: 24 hours

### Status Workflow
```
NEW → OPEN → IN_PROGRESS → [PENDING_CUSTOMER_RESPONSE | ESCALATED | RESOLVED] → CLOSED
```

### Agent Tiers
- **L1**: First-line support, max 10 active tickets
- **L2**: Advanced support, max 8 active tickets
- **L3**: Specialist support, max 5 active tickets

## Configuration

The application uses environment variables for configuration:

```bash
# Optional: Set base path for deployment
export APP_BASE_PATH="/support-api"
```

## Architecture

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: Simple dict-based storage for demo purposes
- **Docker Ready**: Production-ready containerization

## Sample Data

The application includes sample data with:
- 4 support agents across different tiers
- 4 example tickets with various priorities and statuses
- Realistic customer scenarios

## Development

### Project Structure
```
src/
├── main.py              # FastAPI application
├── schemas.py           # Pydantic models
├── routes/
│   └── api.py          # API endpoints
├── services/
│   └── core.py         # Business logic
├── database.py         # In-memory storage
└── models.py           # Data model definitions
```

### Adding Features

1. Define new Pydantic schemas in `schemas.py`
2. Add business logic to `services/core.py`
3. Create API endpoints in `routes/api.py`
4. Update the data model in `models.py`

This application demonstrates a complete support ticket system suitable for small to medium-sized organizations.