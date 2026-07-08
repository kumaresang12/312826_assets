# Support Ticket Management API

Multi-channel support ticket workflow system with routing, SLA management, and customer portal.

## Features

- **Multi-channel Ticket Creation** - Support for phone, email, and web portal channels
- **Intelligent Routing** - Automatic tier assignment based on category and complexity
- **SLA Management** - Dynamic SLA calculation based on priority and customer tier
- **Agent Management** - Skill-based routing with capacity management
- **Escalation Workflows** - Automatic and manual ticket escalation
- **Customer Portal** - Self-service capabilities with account management

## Quick Start

### Using Docker

```bash
# Build the image
docker build -t support-ticket-api .

# Run the container
docker run -p 8000:8000 support-ticket-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at http://localhost:8000

## API Documentation

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **OpenAPI JSON**: http://localhost:8000/openapi.json

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Tickets
- `GET /api/v1/tickets` - List tickets with filtering and pagination
- `POST /api/v1/tickets` - Create new support ticket
- `GET /api/v1/tickets/{id}` - Get ticket details
- `PUT /api/v1/tickets/{id}` - Update ticket
- `POST /api/v1/tickets/{id}/assign` - Assign ticket to agent
- `POST /api/v1/tickets/{id}/escalate` - Escalate ticket to higher tier

### Agents
- `GET /api/v1/agents` - List support agents
- `POST /api/v1/agents` - Create new agent
- `GET /api/v1/agents/{id}` - Get agent details
- `PUT /api/v1/agents/{id}` - Update agent

### Customers
- `GET /api/v1/customers` - List customers
- `POST /api/v1/customers` - Create new customer
- `GET /api/v1/customers/{id}` - Get customer details
- `PUT /api/v1/customers/{id}` - Update customer

## Business Logic

### Priority Levels
- **P1**: Critical - Service interruption, security issues
- **P2**: High - Major functionality issues
- **P3**: Medium - Minor issues, feature requests
- **P4**: Low - General inquiries, documentation

### Customer Tiers
- **Basic**: Standard SLA times
- **Premium**: Reduced SLA times (75% of basic)
- **Enterprise**: Fastest response (50% of basic SLA)

### Support Tiers
- **T1**: General support, billing, account management
- **T2**: Technical issues, feature requests
- **T3**: Complex technical, security, compliance

### SLA Calculation

Response SLA (minutes):
- P1 Enterprise: 5min, P1 Others: 15min
- P2 Enterprise: 15min, P2 Premium: 30min, P2 Basic: 60min
- P3 Enterprise: 60min, P3 Premium: 120min, P3 Basic: 240min
- P4 Enterprise: 120min, P4 Others: 240min

Resolution SLA (hours):
- P1: 4 hours (2 for enterprise)
- P2: 8 hours (4 for enterprise)  
- P3: 24 hours (12 for enterprise)
- P4: 72 hours (36 for enterprise)

### Automatic Routing
- **Billing/Account**: Auto-assigned to T1
- **Technical Issues**: Auto-assigned to T2  
- **Security/Compliance**: Auto-assigned to T3
- **Service Interruption**: Auto-assigned to T3

## Sample Data

The application includes sample data for testing:

### Customers
- **TechCorp Solutions** (Enterprise) - Sarah Chen
- **StartupIO** (Premium) - Michael Rodriguez  
- **Individual User** (Basic) - Jennifer Walsh
- **MegaCorp Industries** (Enterprise) - David Kumar

### Agents
- **Alex Thompson** (T1) - General Support, 15 ticket capacity
- **Maria Santos** (T2) - Technical Support, 12 ticket capacity
- **Robert Kim** (T3) - Senior Support, 8 ticket capacity
- **Lisa Anderson** (T1) - Onboarding (currently unavailable)

### Sample Tickets
- Payment processing issues (P2, Billing)
- Application crashes (P1, Technical) 
- SSO documentation request (P3, Onboarding)
- EU service outage (P1, Service Interruption)
- Dark mode feature request (P4, Feature Request)

## Configuration

Environment variables (optional):
- `APP_BASE_PATH`: Base path for deployment behind reverse proxy
- `ENVIRONMENT`: Application environment (development/production)

## Architecture

- **FastAPI** - Modern Python web framework
- **Pydantic** - Data validation and serialization
- **In-memory Storage** - Dict-based data persistence
- **Uvicorn** - ASGI server for production deployment
- **Docker** - Containerized deployment

The application uses in-memory storage for simplicity. In production, replace with PostgreSQL, MongoDB, or your preferred database.

## License

MIT License