# Support Ticket Management API

A FastAPI-based support ticket management system with team assignments, escalation workflows, and analytics.

## Features

- **Ticket Management**: Create, update, and track support tickets with automated priority calculation
- **Team Management**: Organize support teams by category and escalation levels
- **Smart Assignment**: Automatic ticket routing based on category, priority, and team workload
- **Comments System**: Add internal and customer-facing comments to tickets
- **Escalation Workflow**: Escalate tickets between support levels with handoff notes
- **Analytics**: Track SLA compliance, resolution times, and team performance metrics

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

- **Interactive API Docs**: http://localhost:8000/docs
- **ReDoc Documentation**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/api/v1/health

## Key Endpoints

### Tickets
- `GET /api/v1/tickets` - List tickets with filtering and pagination
- `POST /api/v1/tickets` - Create new ticket
- `GET /api/v1/tickets/{id}` - Get ticket details
- `PUT /api/v1/tickets/{id}` - Update ticket
- `POST /api/v1/tickets/{id}/comments` - Add comment
- `POST /api/v1/tickets/{id}/escalate` - Escalate ticket

### Teams
- `GET /api/v1/teams` - List support teams
- `POST /api/v1/teams` - Create team
- `GET /api/v1/teams/{id}` - Get team details
- `PUT /api/v1/teams/{id}` - Update team
- `DELETE /api/v1/teams/{id}` - Delete team

### Analytics
- `GET /api/v1/analytics/metrics` - Get performance metrics

## Business Logic

### Priority Calculation
Tickets automatically calculate priority based on impact × urgency matrix:
- **Critical**: Revenue impact + Critical urgency
- **High**: Organization impact + Critical urgency, or Revenue impact + High urgency
- **Medium**: Department impact + Medium urgency
- **Low**: Single user impact + Low urgency

### SLA Management
- **Critical**: 30 minutes
- **High**: 2 hours  
- **Medium**: 4 hours
- **Low**: 24 hours

### Auto-Assignment
Tickets are automatically assigned to appropriate teams based on:
- Category matching (technical, billing, account, general)
- Priority level (critical tickets → higher escalation teams)
- Team workload balancing

### Smart Category Detection
If category is not provided, the system analyzes title and description:
- **Technical**: login, password, error, system, API keywords
- **Billing**: invoice, payment, billing, charge keywords
- **Account**: user, profile, permissions, account keywords
- **Other**: Default fallback

## Sample Data

The application includes sample data with:
- 5 support teams across different categories and escalation levels
- 4 sample tickets demonstrating various scenarios
- Comments showing agent-customer interactions

## Environment Variables

- `APP_BASE_PATH`: Base path for the API (default: empty)
- `DEBUG`: Enable debug mode (default: false)

## Architecture

- **FastAPI**: Modern async web framework
- **Pydantic**: Request/response validation
- **In-Memory Storage**: Simple dict-based persistence
- **Automatic Documentation**: OpenAPI/Swagger integration

This is a demonstration application using in-memory storage. For production use, integrate with a proper database system.