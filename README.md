# SAP Operations Intelligence Platform API

API for automated incident triage, anomaly detection, and intelligent operations management.

## Features

- **Incident Management**: Create, update, track incidents with automated triage
- **Anomaly Detection**: Real-time monitoring and alerting for system anomalies
- **Intelligent Recommendations**: AI-powered solution recommendations with approval workflows
- **Agent Decision Auditing**: Complete audit trail of AI agent decisions
- **Executive & Operations Dashboards**: Real-time metrics and system health monitoring

## Quick Start

### Development

1. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application**:
   ```bash
   python app.py
   ```

3. **Access the API**:
   - API Documentation: http://localhost:8000/docs
   - Health Check: http://localhost:8000/api/v1/health

### Docker

1. **Build and run**:
   ```bash
   docker build -t sap-ops-intelligence .
   docker run -p 8000:8000 sap-ops-intelligence
   ```

## API Endpoints

### Core Operations
- `GET /api/v1/health` - Health check
- `GET /api/v1/incidents` - List incidents with filtering
- `POST /api/v1/incidents` - Create new incident
- `GET /api/v1/incidents/{id}` - Get incident details
- `PUT /api/v1/incidents/{id}` - Update incident

### Anomaly Management
- `GET /api/v1/anomalies` - List anomaly alerts
- `POST /api/v1/anomalies/{id}/acknowledge` - Acknowledge anomaly

### Recommendations
- `GET /api/v1/recommendations` - List solution recommendations
- `POST /api/v1/recommendations/{id}/approve` - Approve recommendation
- `POST /api/v1/recommendations/{id}/reject` - Reject recommendation

### Audit & Analytics
- `GET /api/v1/agent-decisions` - Agent decision audit trail
- `GET /api/v1/dashboard/executive` - Executive dashboard metrics
- `GET /api/v1/dashboard/operations` - Operations dashboard data

## Data Models

### Incident
- **Categories**: performance, availability, security, data, integration
- **Priorities**: p1 (critical), p2 (high), p3 (medium), p4 (low)
- **Statuses**: open, in_progress, resolved, closed
- **Auto-generated**: incident_number (INC-NNNN format)

### Anomaly
- **Severities**: critical, high, medium, low
- **Statuses**: active, acknowledged, resolved
- **Metrics**: cpu_utilization, memory_usage, response_time, etc.

### Recommendation
- **Risk Levels**: low, medium, high
- **Statuses**: pending, approved, rejected, executed
- **Includes**: confidence_score, execution_steps

### Agent Decision
- **Agent Types**: triage, anomaly, rca, recommendation
- **Audit Trail**: input_data, output_data, confidence_score, execution_time

## Configuration

Environment variables (optional):
- `APP_BASE_PATH`: Base path for reverse proxy deployment
- `DEBUG`: Enable debug mode (default: false)

## Architecture

- **Backend**: FastAPI with in-memory data store
- **Data Storage**: Python dictionaries (no external database)
- **Authentication**: Not implemented (add as needed)
- **Frontend**: Static file serving for React SPA

## Sample Data

The application includes realistic sample data:
- 4 sample incidents covering different categories and priorities
- 3 sample anomalies with various severity levels
- 2 sample recommendations with approval workflows
- 3 sample agent decisions showing AI decision audit trail

Access the OpenAPI documentation at `/docs` to explore all endpoints and data models.