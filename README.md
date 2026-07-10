# Support Ticket Management System

A comprehensive support ticket management API built with FastAPI, featuring multi-channel intake, SLA tracking, and agent management capabilities.

## Features

- **Multi-channel Ticket Intake**: Support for Slack, Teams, WhatsApp, email, and web channels
- **SLA Tracking**: Automatic SLA calculation and breach monitoring with color-coded status
- **Agent Management**: Agent assignment, workload tracking, and performance metrics
- **Priority Management**: Automatic priority classification based on customer tier and content
- **Audit Trail**: Complete audit log with tamper-proof hash chains
- **Dashboard Analytics**: Real-time statistics and performance insights
- **Comment System**: Internal and external comments with proper visibility controls

## Technology Stack

- **Backend**: FastAPI with Python 3.11+
- **Storage**: In-memory data store (no database required)
- **API Documentation**: OpenAPI 3.0 with automatic Swagger UI
- **Container**: Docker support with production-ready configuration

## Quick Start

### Local Development

1. **Clone and install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application:**
   ```bash
   python app.py
   ```

3. **Access the application:**
   - API: http://localhost:8000
   - Documentation: http://localhost:8000/docs
   - Health Check: http://localhost:8000/api/v1/health

### Docker Deployment

1. **Build the image:**
   ```bash
   docker build -t support-ticket-system .
   ```

2. **Run the container:**
   ```bash
   docker run -p 8000:8000 support-ticket-system
   ```

## API Endpoints

### Ticket Management
- `GET /api/v1/tickets` - List tickets with filtering and pagination
- `POST /api/v1/tickets` - Create new ticket
- `GET /api/v1/tickets/{id}` - Get ticket details with comments and audit trail
- `PUT /api/v1/tickets/{id}` - Update ticket
- `POST /api/v1/tickets/{id}/assign` - Assign ticket to agent
- `POST /api/v1/tickets/{id}/comments` - Add comment to ticket

### Agent Management
- `GET /api/v1/agents` - List agents with filtering
- `POST /api/v1/agents` - Create new agent
- `GET /api/v1/agents/{id}` - Get agent details
- `PUT /api/v1/agents/{id}` - Update agent

### Analytics & Monitoring
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/sla/status` - Get SLA status for active tickets
- `GET /api/v1/health` - Health check endpoint

## Business Logic

### Priority Classification
- **P1**: Enterprise customers with critical keywords (critical, down, urgent)
- **P2**: Premium customers with important keywords or enterprise with normal issues
- **P3**: Basic customers with urgent keywords or premium with normal issues
- **P4**: General questions and requests

### SLA Configuration
- **P1**: 30-minute response, 4-hour resolution
- **P2**: 2-hour response, 8-hour resolution
- **P3**: 8-hour response, 24-hour resolution
- **P4**: 24-hour response, 72-hour resolution

### SLA Status Color Coding
- **GREEN**: >4 hours remaining
- **YELLOW**: 2-4 hours remaining
- **ORANGE**: 1-2 hours remaining
- **RED**: <1 hour remaining
- **BREACHED**: Past due

### Ticket Status Flow
```
open → in_progress → pending ↔ in_progress → resolved → closed
```

## Data Models

The system manages four main entities:

- **Tickets**: Support requests with SLA tracking and assignment
- **Agents**: Support staff with skills, capacity, and workload management
- **Comments**: Conversation history with internal/external visibility
- **Audit Events**: Tamper-proof activity log with hash chains

## Configuration

Environment variables (optional):
- `APP_BASE_PATH`: Base path for API routes (default: "")
- `ENVIRONMENT`: Application environment (default: "development")
- `DEBUG`: Enable debug mode (default: true)

## Sample Data

The application automatically seeds with realistic sample data on startup:
- 4 sample agents across different support levels
- 4 sample tickets with various priorities and channels
- Sample comments and audit events

## Development

The application uses an in-memory data store that persists for the lifetime of the process. This makes it perfect for development, testing, and demo environments without requiring database setup.

All API endpoints are fully documented with OpenAPI 3.0 and accessible via the built-in Swagger UI at `/docs`.

## Production Notes

- The in-memory store resets on application restart
- For production use, consider implementing persistent storage
- All endpoints include proper error handling and validation
- CORS is configured for development (update for production)
- Docker container runs with non-root user for security