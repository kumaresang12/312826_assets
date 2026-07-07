# IT Support Ticketing System

A comprehensive IT support ticketing system API built with FastAPI for managing support tickets, agents, categories, and teams.

## Features

- **Ticket Management**: Create, update, assign, and track IT support tickets
- **Agent Management**: Manage support agents with skills, workload, and availability
- **Team Organization**: Organize agents into specialized teams
- **Auto-Assignment**: Intelligent ticket assignment based on agent skills and workload
- **Priority System**: Automatic priority calculation based on impact, urgency, and category
- **SLA Management**: Automatic SLA deadline calculation based on priority levels
- **Search & Filtering**: Advanced filtering and search capabilities
- **Categories**: Predefined ticket categories with subcategories

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t it-support-api .
docker run -p 8000:8000 it-support-api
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
- **ReDoc Documentation**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/api/v1/health

## API Endpoints

### Tickets
- `GET /api/v1/tickets` - List tickets with filtering and pagination
- `POST /api/v1/tickets` - Create new ticket
- `GET /api/v1/tickets/{id}` - Get ticket details
- `PUT /api/v1/tickets/{id}` - Update ticket
- `POST /api/v1/tickets/{id}/assign` - Assign ticket to agent

### Agents
- `GET /api/v1/agents` - List agents with filtering
- `POST /api/v1/agents` - Create new agent
- `GET /api/v1/agents/{id}` - Get agent details
- `PUT /api/v1/agents/{id}` - Update agent

### Teams
- `GET /api/v1/teams` - List all teams
- `POST /api/v1/teams` - Create new team
- `GET /api/v1/teams/{id}` - Get team details
- `PUT /api/v1/teams/{id}` - Update team

### Categories
- `GET /api/v1/categories` - Get ticket categories

## Business Logic

### Priority Assignment
Tickets are automatically assigned priority (1-5) based on:
- **P1**: Impact > 50 OR urgency = critical OR category = security
- **P2**: Impact > 10 OR urgency = high  
- **P3**: Urgency = medium
- **P4**: Urgency = low
- **P5**: Default

### SLA Deadlines
- **P1**: 2 hours
- **P2**: 8 hours
- **P3**: 24 hours
- **P4**: 72 hours
- **P5**: 720 hours (30 days)

### Auto-Assignment Algorithm
Tickets are automatically assigned to agents based on:
1. Agent has matching skill for ticket category (≥3 rating)
2. Agent status is "available"
3. Agent workload is below capacity
4. Preference given to highest skill level, then lowest workload

### Agent Capacity
- **Junior**: 5 concurrent tickets
- **Mid**: 8 concurrent tickets
- **Senior**: 10 concurrent tickets
- **Expert**: 12 concurrent tickets

## Sample Data

The application includes sample data:
- **5 Support Agents** with different skill levels
- **3 Teams**: Desktop Support, Network Infrastructure, Security Response
- **5 Categories**: Hardware, Software, Network, Email & Collaboration, Security
- **4 Sample Tickets** in various states

## Architecture

- **FastAPI**: Modern Python web framework
- **In-Memory Storage**: Simple dict-based storage (no database required)
- **Pydantic**: Data validation and serialization
- **Automatic Documentation**: OpenAPI/Swagger integration
- **Docker Ready**: Production-ready containerization

## Environment Variables

```bash
APP_BASE_PATH=     # Base path for API (optional)
HOST=0.0.0.0      # Server host
PORT=8000         # Server port
API_VERSION=v1    # API version
```

## Development

The application uses an in-memory data store, so all data is reset when the server restarts. This makes it perfect for development and testing without requiring database setup.

## Support

For issues or questions about this IT Support Ticketing System, please refer to the API documentation at `/docs` for detailed endpoint specifications and examples.