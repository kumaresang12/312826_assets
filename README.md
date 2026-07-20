# Ticket Management System API

A FastAPI-based ticket management system for handling support tickets, agents, and knowledge base articles.

## Features

- **Ticket Management**: Create, update, assign, and track support tickets with SLA monitoring
- **Agent Management**: Manage support agents with categories, tiers, and availability status
- **Knowledge Base**: Maintain searchable knowledge articles with categories and tags
- **Dashboard**: Real-time statistics and analytics for ticket management
- **RESTful API**: Complete OpenAPI 3.0 specification with request/response validation

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run the container
docker build -t ticket-management-system .
docker run -p 8000:8000 ticket-management-system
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

- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **OpenAPI JSON**: `http://localhost:8000/openapi.json`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Tickets
- `GET /api/v1/tickets` - List tickets with filtering and pagination
- `POST /api/v1/tickets` - Create a new ticket
- `GET /api/v1/tickets/{id}` - Get ticket by ID
- `PUT /api/v1/tickets/{id}` - Update ticket
- `DELETE /api/v1/tickets/{id}` - Delete ticket
- `POST /api/v1/tickets/{id}/assign` - Assign ticket to agent

### Agents
- `GET /api/v1/agents` - List agents with filtering
- `POST /api/v1/agents` - Create a new agent
- `GET /api/v1/agents/{id}` - Get agent by ID
- `PUT /api/v1/agents/{id}` - Update agent
- `DELETE /api/v1/agents/{id}` - Delete agent

### Knowledge Base
- `GET /api/v1/knowledge-base` - List knowledge articles
- `POST /api/v1/knowledge-base` - Create a new article
- `GET /api/v1/knowledge-base/{id}` - Get article by ID
- `PUT /api/v1/knowledge-base/{id}` - Update article
- `DELETE /api/v1/knowledge-base/{id}` - Delete article

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Business Rules

### Ticket Management
- Tickets are auto-assigned sequential numbers (TKT-000001, TKT-000002, etc.)
- SLA deadlines are calculated based on priority and category combinations
- Status transitions follow: CREATED → SUBMITTED → ASSIGNED → IN_PROGRESS → RESOLVED → CLOSED
- Overdue status is calculated in real-time based on SLA deadlines

### Agent Management
- Agents have categories (Technical, Billing, Account) and tiers (1-3)
- Email addresses must be unique across all agents
- When deleting agents, active tickets are reassigned to available agents in the same category

### Knowledge Base
- Articles have draft, published, and archived states
- View counts increment automatically when published articles are accessed
- Search functionality covers both title and content

### SLA Configuration
Priority and category matrix determines SLA deadlines:
- **P1**: 15-30 minutes depending on category
- **P2**: 1-2 hours depending on category  
- **P3**: 4-8 hours depending on category
- **P4**: 8-16 hours depending on category

## Data Storage

This application uses in-memory storage for simplicity. All data is stored in Python dictionaries and will be reset when the application restarts. For production use, consider integrating with a persistent database.

## Sample Data

The application automatically seeds sample data on startup including:
- 4 sample agents across different categories and tiers
- 4 sample tickets with various priorities and statuses
- 4 sample knowledge articles in different categories

## Configuration

Environment variables can be set in a `.env` file:

- `APP_BASE_PATH`: Base path for the application (default: empty)
- `HOST`: Server host (default: 0.0.0.0)
- `PORT`: Server port (default: 8000)

## Development

The codebase follows FastAPI best practices:

- **Pydantic models** for request/response validation
- **Dependency injection** for data store access
- **Modular structure** with separated routes, services, and schemas
- **Type hints** throughout the codebase
- **Error handling** with appropriate HTTP status codes