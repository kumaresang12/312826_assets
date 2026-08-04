# Unilever SAP Observability Platform API

API for managing agentic service management and observability across SAP S/4HANA operations.

## Features

- **Dashboard Management**: Create and manage observability dashboards for different business domains
- **Incident Tracking**: Full lifecycle incident management with severity levels and assignment
- **Agent Management**: Deploy and control intelligent agents for automated monitoring and optimization
- **In-Memory Storage**: Fast, lightweight data persistence for development and testing

## Quick Start

### Local Development

1. **Install Dependencies**
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the Application**
   ```bash
   python app.py
   ```

3. **Access the API**
   - API Documentation: http://localhost:8000/docs
   - Health Check: http://localhost:8000/api/v1/health

### Docker Deployment

1. **Build the Image**
   ```bash
   docker build -t sap-observability-api .
   ```

2. **Run the Container**
   ```bash
   docker run -p 8000:8000 sap-observability-api
   ```

## API Endpoints

### Dashboards
- `GET /api/v1/dashboards` - List dashboards with filtering and pagination
- `POST /api/v1/dashboards` - Create new dashboard
- `GET /api/v1/dashboards/{id}` - Get dashboard details
- `PUT /api/v1/dashboards/{id}` - Update dashboard
- `DELETE /api/v1/dashboards/{id}` - Delete dashboard

### Incidents
- `GET /api/v1/incidents` - List incidents with advanced filtering and sorting
- `POST /api/v1/incidents` - Create new incident
- `GET /api/v1/incidents/{id}` - Get incident details
- `PUT /api/v1/incidents/{id}` - Update incident (auto-resolves when status changes)
- `DELETE /api/v1/incidents/{id}` - Delete incident

### Agents
- `GET /api/v1/agents` - List agents with filtering
- `POST /api/v1/agents` - Create new agent
- `GET /api/v1/agents/{id}` - Get agent details
- `PUT /api/v1/agents/{id}` - Update agent configuration
- `DELETE /api/v1/agents/{id}` - Delete agent
- `POST /api/v1/agents/{id}/start` - Start agent execution
- `POST /api/v1/agents/{id}/stop` - Stop agent execution

## Domain Types

### Dashboard Types
- `supply_chain` - Supply chain performance and logistics monitoring
- `production` - Manufacturing operations and OEE tracking
- `financial` - Financial metrics and budget monitoring
- `system_health` - SAP system performance and availability
- `compliance` - Regulatory compliance and audit tracking

### Incident Severities
- `critical` - Business-critical issues requiring immediate attention
- `high` - High-impact issues affecting operations
- `medium` - Moderate impact with scheduled resolution
- `low` - Minor issues with flexible resolution timeline

### Agent Types
- `supply_chain` - Intelligence agents for supply chain optimization
- `production` - Agents for production line efficiency and scheduling
- `financial` - Anomaly detection and financial monitoring agents
- `system_health` - System performance and predictive maintenance agents
- `compliance` - Regulatory compliance and audit automation agents

## Sample Data

The application automatically seeds sample data on startup, including:

- **5 Dashboards** across all business domains and regions
- **5 Incidents** with varying severities and systems
- **5 Agents** with realistic configurations for different use cases

## Configuration

Environment variables can be configured via `.env` file:

- `APP_BASE_PATH` - Base path prefix for the API (optional)
- `DEBUG` - Enable debug mode (default: false)
- `CORS_ORIGINS` - CORS allowed origins (default: *)

## Architecture

- **FastAPI** - Modern Python web framework with automatic OpenAPI documentation
- **Pydantic v2** - Data validation and serialization
- **In-Memory Storage** - Dict-based storage for development and testing
- **Modular Design** - Clean separation between routes, services, and data layers

## Business Logic

### Incident Management
- Auto-generates unique incident numbers in format `INC-XXXXXX`
- Automatically sets `resolved_at` timestamp when status changes to "resolved"
- Supports advanced filtering by severity, status, system, assignee, and creation date

### Agent Lifecycle
- Agents created with `inactive` status by default
- Start/stop operations update execution timestamps
- Configuration supports complex nested JSON structures for agent parameters

### Dashboard Configuration
- Flexible JSON configuration for dashboard-specific settings
- Regional deployment tracking
- Status management (active/inactive/maintenance)

## Development

The application uses a modular architecture:

- `src/main.py` - FastAPI application setup and static file serving
- `src/routes/api.py` - REST API route handlers
- `src/services/core.py` - Business logic and data operations
- `src/schemas.py` - Pydantic models for request/response validation
- `src/database.py` - In-memory storage abstraction
- `src/models.py` - Data model definitions

For production deployment, replace the in-memory storage with a persistent database solution.