# Support Ticket Management API

REST API for comprehensive support ticket management with customer and agent tracking, SLA monitoring, and analytics.

## Features

- **Ticket Management**: Create, update, assign, and resolve support tickets
- **Agent Management**: Manage support agents with skills and workload tracking
- **Customer Management**: Track customers across different tiers (enterprise, premium, standard, trial)
- **SLA Monitoring**: Automatic SLA calculation based on priority and customer tier
- **Analytics**: Performance metrics, SLA compliance, and ticket volume analytics
- **Search & Filtering**: Comprehensive filtering and search across all entities

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t support-ticket-api .
docker run -p 8000:8000 support-ticket-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, visit:
- **OpenAPI/Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

## Key Endpoints

### Tickets
- `GET /api/v1/tickets` - List tickets with filtering
- `POST /api/v1/tickets` - Create new ticket
- `GET /api/v1/tickets/{id}` - Get ticket details
- `PUT /api/v1/tickets/{id}` - Update ticket
- `POST /api/v1/tickets/{id}/assign` - Assign ticket to agent
- `POST /api/v1/tickets/{id}/resolve` - Resolve ticket

### Agents
- `GET /api/v1/agents` - List agents
- `POST /api/v1/agents` - Create new agent
- `GET /api/v1/agents/{id}` - Get agent details
- `PUT /api/v1/agents/{id}` - Update agent
- `DELETE /api/v1/agents/{id}` - Deactivate agent

### Customers
- `GET /api/v1/customers` - List customers
- `POST /api/v1/customers` - Create new customer
- `GET /api/v1/customers/{id}` - Get customer details
- `PUT /api/v1/customers/{id}` - Update customer

### Analytics
- `GET /api/v1/analytics/metrics` - Get comprehensive analytics

## Business Logic

### SLA Calculation
SLA due dates are automatically calculated based on:
- **Priority levels**: P1 (4h), P2 (24h), P3 (72h), P4 (120h)
- **Customer tiers**: Enterprise (4x faster), Premium (2x faster), Standard (normal), Trial (2x slower)

### Agent Assignment
- Agents have configurable concurrent ticket limits
- Only active agents can be assigned tickets
- Assignment changes ticket status from 'new' to 'open'

### Ticket Lifecycle
1. **New** - Just created, unassigned
2. **Open** - Assigned to an agent
3. **In Progress** - Agent working on it
4. **Waiting** - Waiting for customer response
5. **Resolved** - Solution provided
6. **Closed** - Customer confirmed resolution

## Sample Data

The application includes sample data:
- 5 customers across different tiers
- 4 support agents with various skills
- 5 sample tickets in different states

## Architecture

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: No database required for development
- **Uvicorn**: ASGI server for production deployment

## Environment Variables

- `APP_BASE_PATH`: Base path for API (default: "")
- `DEBUG`: Enable debug mode (default: false)
- `LOG_LEVEL`: Logging level (default: info)

## Health Check

`GET /api/v1/health` returns `{"status": "healthy"}` for monitoring.