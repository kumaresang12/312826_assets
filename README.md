# CCTV Installation Request Platform

A comprehensive platform for managing CCTV installation requests, approval workflows, and technician assignments.

## Features

- **Request Management**: Create, update, and track CCTV installation requests
- **Multi-level Approval Workflow**: 3-tier approval process for request authorization
- **Technician Management**: Manage technician profiles, skills, and availability
- **Assignment Scheduling**: Assign technicians to approved requests with conflict detection
- **Dashboard & Analytics**: Real-time metrics and reporting capabilities
- **Status Tracking**: Complete request lifecycle from draft to completion

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t cctv-platform .
docker run -p 8000:8000 cctv-platform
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

- **Interactive API Docs**: `http://localhost:8000/docs`
- **OpenAPI Schema**: `http://localhost:8000/openapi.json`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Endpoints

### Requests
- `GET /api/v1/requests` - List installation requests (with filtering)
- `POST /api/v1/requests` - Create new request
- `GET /api/v1/requests/{id}` - Get request details
- `PUT /api/v1/requests/{id}` - Update request
- `POST /api/v1/requests/{id}/submit` - Submit for approval

### Approvals
- `GET /api/v1/approvals` - Get pending approvals
- `POST /api/v1/approvals/{request_id}/approve` - Approve request
- `POST /api/v1/approvals/{request_id}/reject` - Reject request

### Technicians
- `GET /api/v1/technicians` - List technicians
- `POST /api/v1/technicians` - Create technician
- `GET /api/v1/technicians/{id}` - Get technician details
- `PUT /api/v1/technicians/{id}` - Update technician

### Assignments
- `GET /api/v1/assignments` - List assignments (with filtering)
- `POST /api/v1/assignments` - Create assignment
- `POST /api/v1/assignments/{id}/start` - Start work
- `POST /api/v1/assignments/{id}/complete` - Complete assignment

### Dashboard & Reports
- `GET /api/v1/dashboard` - Get dashboard metrics
- `GET /api/v1/reports/requests` - Export requests report

## Data Model

### Request Status Flow
```
draft → submitted → under_review → approved → scheduled → in_progress → completed → closed
```

### Approval Workflow
- **Level 1**: Department Manager approval
- **Level 2**: Security Director approval  
- **Level 3**: Finance approval for budget authorization

### Priority Levels
- **Critical**: Emergency security needs, immediate processing
- **High**: Important security upgrades, expedited review
- **Medium**: Standard installations, normal processing
- **Low**: Nice-to-have improvements, lower priority

## Sample Data

The application includes sample data:
- 3 sample installation requests
- 3 sample technicians with different skill sets
- 1 sample assignment with approval workflow

## Configuration

Environment variables can be set in `.env` file:

- `APP_BASE_PATH`: Base path for API endpoints (default: "")
- `DEBUG`: Enable debug mode (default: false)
- `LOG_LEVEL`: Logging level (default: info)

## Architecture

- **Backend**: FastAPI with Pydantic validation
- **Storage**: In-memory data store (development)
- **Authentication**: Ready for integration with OAuth/JWT
- **Frontend**: Static file serving for React SPA

## Development

The platform uses:
- **FastAPI** for REST API with automatic OpenAPI documentation
- **Pydantic** for data validation and serialization
- **In-memory storage** for development and testing
- **Docker** for containerized deployment

## Production Considerations

For production deployment:
- Replace in-memory store with PostgreSQL/MySQL database
- Add authentication and authorization
- Implement proper logging and monitoring
- Set up CI/CD pipelines
- Configure environment-specific settings