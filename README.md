# SAP Service Management Platform API

API for SAP monitoring, incident management, and agentic workflow orchestration.

## Features

- **Incident Management**: Create, track, and resolve SAP system incidents
- **SAP System Registry**: Manage and monitor SAP system configurations
- **Automated Remediation**: Execute remediation actions with approval workflows
- **Real-time Dashboard**: Monitor system health and performance metrics
- **Agentic Workflows**: AI-powered incident triage and resolution

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t sap-service-management .
docker run -p 8000:8000 sap-service-management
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

- **Interactive docs**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **OpenAPI spec**: http://localhost:8000/openapi.json

## Core Endpoints

### Incidents
- `GET /api/v1/incidents` - List incidents with filtering
- `POST /api/v1/incidents` - Create new incident
- `GET /api/v1/incidents/{id}` - Get incident details
- `PUT /api/v1/incidents/{id}` - Update incident
- `POST /api/v1/incidents/{id}/remediation-actions` - Execute remediation

### SAP Systems
- `GET /api/v1/sap-systems` - List SAP systems
- `POST /api/v1/sap-systems` - Register new system
- `GET /api/v1/sap-systems/{id}` - Get system details
- `PUT /api/v1/sap-systems/{id}` - Update system
- `DELETE /api/v1/sap-systems/{id}` - Delete system

### Remediation Actions
- `GET /api/v1/remediation-actions` - List actions
- `GET /api/v1/remediation-actions/{id}` - Get action details
- `PUT /api/v1/remediation-actions/{id}` - Update action status

### Dashboard
- `GET /api/v1/dashboard/metrics` - Get real-time metrics

## Sample Data

The application seeds with sample data including:
- Production S/4HANA system
- BI/4 Analytics system  
- BTP Integration platform
- Process Mining system
- Sample incidents across different SAP domains
- Example remediation actions

## Configuration

Set the `APP_BASE_PATH` environment variable to deploy under a subpath:

```bash
export APP_BASE_PATH=/sap-management
python app.py
```

## Architecture

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **In-memory storage**: No external database dependencies
- **Containerized**: Ready for Docker deployment

## SAP Domains Supported

- **Dialog**: Interactive user sessions
- **Batch**: Background job processing
- **Database**: Database layer monitoring
- **RFC**: Remote function call interfaces  
- **Business**: Business process monitoring

## Incident Severity Levels

- **P1**: Critical - System down, major business impact
- **P2**: High - Significant functionality impaired
- **P3**: Medium - Minor functionality affected
- **P4**: Low - Cosmetic issues, enhancement requests

## System Health Status

- **Healthy**: All systems operational (last heartbeat < 5min)
- **Warning**: Systems degraded (last heartbeat 5-15min)
- **Critical**: Systems down/unavailable (last heartbeat > 15min)