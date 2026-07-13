# Claims Processing API

Integrated claims workflow with intake, verification, coverage validation, routing, and settlement.

## Features

- **Claims Management**: Create, update, and process insurance claims
- **Policy Management**: Manage health and life insurance policies  
- **Automated Processing**: Claims validation with complexity scoring and routing
- **Audit Trail**: Complete audit logging for compliance and tracking
- **RESTful API**: OpenAPI 3.0 compliant endpoints with validation

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run
docker build -t claims-processing-api .
docker run -p 8000:8000 claims-processing-api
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

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **OpenAPI JSON**: http://localhost:8000/openapi.json

## Architecture

- **FastAPI**: Modern, fast web framework with automatic validation
- **In-Memory Storage**: Dict-based storage for development/testing
- **Pydantic**: Data validation using Python type annotations
- **Uvicorn**: High-performance ASGI server

## Key Endpoints

- `GET /api/v1/health` - Health check
- `POST /api/v1/claims` - Create new claim
- `GET /api/v1/claims` - List claims with filtering
- `POST /api/v1/claims/{id}/process` - Process claim through validation
- `GET /api/v1/policies` - List policies
- `GET /api/v1/audit-logs` - Audit trail

## Business Logic

### Claims Processing
1. **Intake**: Validate policy and create claim record
2. **Scoring**: Calculate complexity score (0-100) based on amount, type, description
3. **Routing**: Auto-approve low complexity (<25), route others to specialists
4. **Tracking**: Complete audit trail for all status changes

### Policy Validation
- Automatic status computation based on effective/expiration dates
- Coverage limit validation for claims
- Policy holder verification

### Routing Rules
- Score < 25: Auto-approve
- Score 25-50: Claims Specialist
- Score 50-75: Senior Claims Specialist  
- Score > 75: Investigation Team

## Data Models

- **Claims**: Core claim records with processing status
- **Policies**: Insurance policy details and coverage
- **Audit Logs**: Immutable audit trail for compliance

## Development

The application uses an in-memory dict for data storage, making it perfect for development and testing without database dependencies.

Sample data is automatically seeded on startup including policies and claims for immediate testing.