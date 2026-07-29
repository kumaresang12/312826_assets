# SAP Observability Platform API

SAP telemetry-driven observability platform with incident management and analytics.

## Features

- **Incident Management**: Create, track, and resolve incidents with severity levels (P1, P2, P3)
- **System Monitoring**: Register and monitor SAP systems across different environments
- **Remediation Actions**: Execute automated remediation actions for incidents
- **Executive Dashboard**: High-level system health and incident metrics
- **Operations Dashboard**: Real-time metrics, alerts, and correlation events
- **System Metrics**: Time-series data for CPU, memory, response times, and error rates

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t sap-observability-platform .
docker run -p 8000:8000 sap-observability-platform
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

- **OpenAPI Docs**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Endpoints

### Incidents
- `GET /api/v1/incidents` - List incidents with filtering and pagination
- `POST /api/v1/incidents` - Create new incident
- `GET /api/v1/incidents/{id}` - Get incident details
- `PUT /api/v1/incidents/{id}` - Update incident
- `DELETE /api/v1/incidents/{id}` - Delete incident
- `POST /api/v1/incidents/{id}/remediation` - Execute remediation action

### Systems
- `GET /api/v1/systems` - List SAP systems
- `POST /api/v1/systems` - Register new system
- `GET /api/v1/systems/{id}` - Get system details
- `PUT /api/v1/systems/{id}` - Update system
- `DELETE /api/v1/systems/{id}` - Delete system
- `GET /api/v1/systems/{id}/metrics` - Get system metrics

### Dashboards
- `GET /api/v1/dashboards/executive` - Executive dashboard metrics
- `GET /api/v1/dashboards/operations` - Operations dashboard with real-time data

## System Types

- **S4HANA**: SAP S/4HANA ERP system
- **BTP**: SAP Business Technology Platform
- **SAC**: SAP Analytics Cloud
- **SuccessFactors**: SAP SuccessFactors HCM
- **Ariba**: SAP Ariba procurement
- **Concur**: SAP Concur travel and expense

## Environments

- **production**: Production systems
- **staging**: Staging/pre-production systems  
- **development**: Development systems

## Incident Severity Levels

- **P1**: Critical - System down or major functionality impacted
- **P2**: High - Significant impact but workarounds available
- **P3**: Medium - Minor impact or cosmetic issues

## Data Storage

This application uses in-memory storage for development and testing. All data is stored in Python dictionaries and will be lost when the application restarts. For production use, replace the in-memory storage with a persistent database.

## Sample Data

The application automatically seeds sample data on startup:
- 5 SAP systems across different types and environments
- 3 sample incidents with different severity levels
- Mock metrics and dashboard data

## Configuration

Set environment variables in `.env` file:
- `APP_BASE_PATH`: Base path for API routes (default: empty)
- `DEBUG`: Enable debug mode (default: false)
- `LOG_LEVEL`: Logging level (default: info)