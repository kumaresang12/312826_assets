# Compliance Management Platform API

A comprehensive FastAPI backend for managing compliance frameworks, audit logs, and incident response across HIPAA, PCI DSS, and SOC2 compliance standards.

## Features

- **Audit Log Management**: Track and filter user actions with compliance framework categorization
- **Incident Response**: Create, manage, and track security incidents with automated numbering
- **Compliance Checks**: Define, schedule, and execute compliance verification scripts
- **Dashboard Metrics**: Real-time compliance scoring and incident analytics
- **Multi-Framework Support**: HIPAA, PCI DSS, and SOC2 compliance frameworks

## Quick Start

### Using Docker (Recommended)

```bash
# Build the container
docker build -t compliance-platform .

# Run the application
docker run -p 8000:8000 compliance-platform
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the development server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, visit:
- **Interactive Docs**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Endpoints

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs with filtering
- `GET /api/v1/audit-logs/{id}` - Get specific audit log

### Incidents
- `GET /api/v1/incidents` - List incidents with filtering
- `POST /api/v1/incidents` - Create new incident
- `GET /api/v1/incidents/{id}` - Get specific incident
- `PUT /api/v1/incidents/{id}` - Update incident

### Compliance Checks
- `GET /api/v1/compliance-checks` - List compliance checks
- `POST /api/v1/compliance-checks` - Create new check
- `GET /api/v1/compliance-checks/{id}` - Get specific check
- `PUT /api/v1/compliance-checks/{id}` - Update check
- `POST /api/v1/compliance-checks/{id}/run` - Execute compliance check

### Dashboard
- `GET /api/v1/dashboard/metrics` - Get compliance metrics and statistics

## Data Storage

This implementation uses an in-memory data store for simplicity and development purposes. All data is reset when the application restarts. For production use, integrate with a persistent database.

## Sample Data

The application comes pre-loaded with realistic sample data including:
- Audit log entries across different compliance frameworks
- Security incidents with various severities and statuses  
- Compliance checks for HIPAA, PCI DSS, and SOC2 frameworks

## Configuration

Environment variables can be set via `.env` file:
- `APP_BASE_PATH`: Base URL path for deployment (default: "")
- `ENVIRONMENT`: Environment setting (default: "development")

## Compliance Features

### Audit Logging
- Comprehensive action tracking (CREATE, READ, UPDATE, DELETE, LOGIN, LOGOUT)
- Framework-specific categorization (HIPAA, PCI DSS, SOC2)
- Severity classification and filtering
- IP address and user agent tracking

### Incident Management
- Auto-generated incident numbers (INC-YYYYMMDD-###)
- Status workflow tracking (OPEN → INVESTIGATING → RESOLVED → CLOSED)
- Severity-based prioritization
- Affected systems and remediation tracking

### Compliance Monitoring
- Framework-specific control validation
- Automated check execution with scheduling
- Pass/fail/warning status tracking
- Control category organization

### Dashboard Analytics
- Real-time compliance scoring
- Framework-specific metrics
- Incident trend analysis
- Top violation identification

## Development

The codebase follows FastAPI best practices with:
- Pydantic models for request/response validation
- Dependency injection for data access
- Proper HTTP status codes and error handling
- Comprehensive filtering and pagination
- Type hints throughout

## License

This project is provided as-is for educational and development purposes.