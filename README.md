# Support Ticket Workflow API

Comprehensive support ticket management system with intelligent routing and SLA tracking.

## Features

- **Ticket Management**: Create, update, and track support tickets with automatic SLA calculation
- **Agent Management**: Manage support agents with workload tracking and specialties
- **Intelligent Routing**: Route tickets based on priority, category, and agent availability
- **SLA Tracking**: Automatic SLA breach detection and reporting
- **Queue Management**: View ticket queues by segment, tier, and category
- **Metrics & Analytics**: Comprehensive SLA compliance metrics and reporting

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Tickets
- `GET /api/v1/tickets` - List tickets with filtering and pagination
- `POST /api/v1/tickets` - Create new support ticket
- `GET /api/v1/tickets/{id}` - Get ticket details
- `PUT /api/v1/tickets/{id}` - Update ticket
- `PATCH /api/v1/tickets/{id}/status` - Update ticket status

### Agents
- `GET /api/v1/agents` - List support agents
- `POST /api/v1/agents` - Create new agent
- `GET /api/v1/agents/{id}` - Get agent details
- `PUT /api/v1/agents/{id}` - Update agent
- `GET /api/v1/agents/{id}/workload` - Get agent workload statistics

### Queues & Metrics
- `GET /api/v1/queues` - Get ticket queues with counts
- `GET /api/v1/sla/metrics` - Get SLA compliance metrics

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

The API will be available at `http://localhost:8000`

## Configuration

The application uses environment variables for configuration:

- `APP_BASE_PATH`: Base path for the API (default: empty)

Copy `.env.example` to `.env` and modify as needed.

## Data Model

### Tickets
- **Priority Levels**: Critical P1, High P2, Medium P3, Low P4
- **Status Workflow**: New → Assigned → In Progress → Resolved → Closed
- **Customer Segments**: Enterprise, Mid-Market, SMB, Startup, Partner, Trial
- **Support Tiers**: Premium, Professional, Standard, Community

### SLA Definitions
- **Premium**: 1 hour response, 4 hours resolution
- **Professional**: 4 hours response, 24 hours resolution  
- **Standard**: 24 hours response, 72 hours resolution
- **Community**: Best effort

### Agents
- Support for multiple specialties and teams
- Workload tracking with configurable ticket limits
- Status management (Active, Inactive, On-Call)

## Sample Data

The application includes sample data for development:
- 4 support agents across different teams
- 5 sample tickets with varying priorities and statuses
- Realistic customer data and scenarios

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Architecture

- **Backend**: FastAPI with Python 3.11+
- **Data Storage**: In-memory dictionary (production-ready database integration available)
- **Validation**: Pydantic models with comprehensive validation
- **CORS**: Enabled for frontend integration