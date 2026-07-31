# Load Testing Platform API

API for managing load test scenarios, executions, and real-time metrics.

## Features

- **Scenario Management**: Upload, validate, and manage test scenarios (JMeter, Postman, HAR)
- **Execution Control**: Start, monitor, and cancel load test executions
- **Real-time Metrics**: Get performance metrics and per-endpoint breakdowns
- **Dashboard**: View summary statistics and recent executions

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t load-testing-platform .
```

2. Run the container:
```bash
docker run -p 8000:8000 load-testing-platform
```

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Scenarios
- `GET /api/v1/scenarios` - List all scenarios
- `POST /api/v1/scenarios` - Upload a new scenario (multipart/form-data)
- `GET /api/v1/scenarios/{id}` - Get scenario details
- `PUT /api/v1/scenarios/{id}` - Update scenario metadata
- `DELETE /api/v1/scenarios/{id}` - Delete a scenario
- `POST /api/v1/scenarios/{id}/validate` - Validate scenario and preview endpoints

### Executions
- `GET /api/v1/executions` - List all executions
- `POST /api/v1/executions` - Start a new execution
- `GET /api/v1/executions/{id}` - Get execution details
- `DELETE /api/v1/executions/{id}` - Delete an execution
- `POST /api/v1/executions/{id}/cancel` - Cancel a running execution
- `GET /api/v1/executions/{id}/metrics` - Get real-time metrics
- `GET /api/v1/executions/{id}/metrics/endpoints` - Get per-endpoint metrics

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

## Supported Scenario Types

| Type | Max File Size | Description |
|------|---------------|-------------|
| jmeter | 50 MB | Apache JMeter JMX files |
| postman | 10 MB | Postman Collection JSON |
| har | 100 MB | HTTP Archive files |

## Load Profiles

- **constant**: Fixed number of virtual users
- **step**: Gradually increase users in steps
- **spike**: Sudden burst of users

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`