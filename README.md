# TechFlow Solutions Ticketing API

Comprehensive ticketing system with skill-based routing, SLA management, and multi-channel support.

## Features

- **Multi-channel Support**: Handle tickets from Chat, Email, Phone, and WhatsApp
- **Skill-based Routing**: Assign tickets to agents based on their skills
- **SLA Management**: Automatic SLA calculation and tracking based on priority
- **Customer Management**: Complete customer profiles with ticket history
- **Agent Management**: Track agent performance and workload
- **Dashboard Analytics**: Real-time statistics and KPIs
- **Priority Management**: Critical, High, Medium, Low priority levels
- **Status Tracking**: Full ticket lifecycle management

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t techflow-ticketing .
docker run -p 8000:8000 techflow-ticketing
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
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Endpoints

### Tickets
- `GET /api/v1/tickets` - List all tickets with filtering and pagination
- `POST /api/v1/tickets` - Create a new ticket
- `GET /api/v1/tickets/{id}` - Get specific ticket
- `PUT /api/v1/tickets/{id}` - Update ticket
- `DELETE /api/v1/tickets/{id}` - Delete ticket

### Agents
- `GET /api/v1/agents` - List all agents
- `POST /api/v1/agents` - Create new agent
- `GET /api/v1/agents/{id}` - Get specific agent
- `PUT /api/v1/agents/{id}` - Update agent

### Customers
- `GET /api/v1/customers` - List all customers
- `POST /api/v1/customers` - Create new customer
- `GET /api/v1/customers/{id}` - Get specific customer
- `PUT /api/v1/customers/{id}` - Update customer

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics and KPIs

## Sample Data

The application comes with pre-seeded sample data including:
- 4 customers from different companies
- 4 agents with various skills and statuses
- 5 tickets in different states (created, assigned, in progress, resolved)

## Configuration

Set environment variables in `.env` file:

```env
APP_BASE_PATH=""  # Optional base path for reverse proxy
```

## Architecture

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **In-memory Storage**: Simple dict-based storage for demo purposes
- **Uvicorn**: ASGI server for production deployment

## Business Rules

### SLA Management
- **Critical**: 1 hour SLA
- **High**: 4 hours SLA
- **Medium**: 8 hours SLA
- **Low**: 24 hours SLA

### Agent Routing
- Tickets matched to agents by skill category
- Agent capacity limits enforced (max concurrent tickets)
- Load balancing based on current ticket count

### Status Flow
```
Created → Assigned → In Progress → (Resolved|Escalated|On Hold) → Closed
```

### Performance Metrics
- Average handle time per agent
- CSAT scores tracking
- SLA compliance percentage
- Response time analytics

## Development

The application uses an in-memory data store for simplicity. In production, replace with a proper database like PostgreSQL.

Key directories:
- `src/routes/` - API endpoint definitions
- `src/services/` - Business logic and data operations
- `src/schemas/` - Pydantic models for request/response validation

## License

MIT License - see LICENSE file for details.