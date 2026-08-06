# Password Reset Automation Service API

A FastAPI-based service for automated password reset with Entra ID integration and ServiceNow exception routing.

## Features

- **Password Reset Requests**: Self-service password reset workflow with risk assessment
- **ServiceNow Integration**: Automated ticket creation for complex cases
- **Risk Assessment**: ML-based risk scoring for security validation
- **Audit Logging**: Complete audit trail for compliance and monitoring
- **Real-time Status**: Live updates on reset request progress

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run
docker build -t password-reset-api .
docker run -p 8000:8000 password-reset-api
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

- **OpenAPI Spec**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/api/v1/health`

## Core Endpoints

### Reset Requests
- `GET /api/v1/reset-requests` - List password reset requests
- `POST /api/v1/reset-requests` - Create new reset request
- `GET /api/v1/reset-requests/{id}` - Get request details
- `PUT /api/v1/reset-requests/{id}` - Update request status

### ServiceNow Tickets
- `GET /api/v1/tickets` - List support tickets
- `POST /api/v1/tickets` - Create new ticket
- `GET /api/v1/tickets/{id}` - Get ticket details
- `PUT /api/v1/tickets/{id}` - Update ticket status

### Risk Assessments
- `GET /api/v1/risk-assessments` - List risk assessments
- `POST /api/v1/risk-assessments` - Create risk assessment

### Audit Logs
- `GET /api/v1/audit-logs` - Query audit trail

## Configuration

Set environment variables in `.env` file:

```bash
APP_BASE_PATH=""
ENVIRONMENT="development"
ALLOWED_ORIGINS="*"
```

## Data Model

### Reset Request Statuses
- `pending` - Initial state, awaiting user verification
- `in_progress` - User verification in progress
- `completed` - Password successfully reset
- `failed` - Reset failed (max attempts exceeded)
- `expired` - Request expired (24hr timeout)

### Risk Levels
- `low` (0-30) - Standard verification flow
- `medium` (31-70) - Additional verification required
- `high` (71-100) - Manual review/ServiceNow ticket

### Ticket Categories
- `account_locked` - Account lockout issues
- `verification_failure` - Unable to complete verification
- `policy_exception` - Policy override required
- `unregistered_user` - User not found in directory

## Security Features

- **Risk Scoring**: Location, device, and behavior analysis
- **Verification Steps**: Multi-factor authentication support  
- **Audit Trail**: Complete logging of all actions
- **SLA Management**: Priority-based response times
- **Exception Routing**: Automatic escalation for high-risk requests

## Architecture

- **Backend**: FastAPI with Pydantic validation
- **Storage**: In-memory data store (development)
- **Documentation**: Auto-generated OpenAPI/Swagger
- **Deployment**: Docker containerized

## Development

### Project Structure
```
src/
├── main.py              # FastAPI application setup
├── schemas.py           # Pydantic request/response models
├── routes/api.py        # API route handlers
├── services/core.py     # Business logic and data operations
├── database.py          # In-memory data store
└── models.py            # Data model definitions
```

### Adding New Features

1. Define Pydantic schemas in `schemas.py`
2. Add business logic to `services/core.py`
3. Create API routes in `routes/api.py`
4. Update seed data if needed

### Testing

```bash
# Run the server
python app.py

# Test endpoints
curl http://localhost:8000/api/v1/health
curl http://localhost:8000/api/v1/reset-requests
```

## Production Deployment

For production use:

1. Replace in-memory storage with persistent database
2. Configure proper authentication/authorization
3. Set up monitoring and logging
4. Enable HTTPS/TLS
5. Configure environment-specific settings

## License

MIT License - see LICENSE file for details