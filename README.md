# Manufacturing CRDT Management API

API for managing manufacturing systems, capabilities, and personnel in CRDT migration project.

## Features

- **Systems Management**: Track manufacturing systems with status, type, location, and capacity
- **Capabilities Management**: Monitor system capabilities across categories (automation, quality, monitoring, control)  
- **Personnel Management**: Manage staff records with roles, departments, skills, and certifications
- **Search & Filtering**: Full-text search and filtering by status, type, role, department
- **Pagination**: Configurable page size with navigation metadata

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t manufacturing-crdt-api .
docker run -p 8000:8000 manufacturing-crdt-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **OpenAPI Spec**: http://localhost:8000/openapi.json

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Systems
- `GET /api/v1/systems` - List systems with optional filtering
- `POST /api/v1/systems` - Create new system
- `GET /api/v1/systems/{id}` - Get system details
- `PUT /api/v1/systems/{id}` - Update system
- `DELETE /api/v1/systems/{id}` - Delete system (cascades to capabilities)

### Capabilities  
- `GET /api/v1/capabilities` - List capabilities with optional filtering
- `POST /api/v1/capabilities` - Create new capability
- `GET /api/v1/capabilities/{id}` - Get capability details
- `PUT /api/v1/capabilities/{id}` - Update capability
- `DELETE /api/v1/capabilities/{id}` - Delete capability

### Personnel
- `GET /api/v1/personnel` - List personnel with optional filtering
- `POST /api/v1/personnel` - Create new personnel record
- `GET /api/v1/personnel/{id}` - Get personnel details
- `PUT /api/v1/personnel/{id}` - Update personnel record
- `DELETE /api/v1/personnel/{id}` - Delete personnel record

## Query Parameters

### Common Filters
- `search` - Text search across name/description/email fields
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### System Filters
- `status` - Filter by status: `active`, `maintenance`, `offline`
- `type` - Filter by type: `production`, `testing`, `development`

### Capability Filters  
- `category` - Filter by category: `automation`, `quality`, `monitoring`, `control`
- `system_id` - Filter by parent system UUID

### Personnel Filters
- `role` - Filter by role: `operator`, `technician`, `engineer`, `supervisor`, `manager`
- `department` - Filter by department: `production`, `maintenance`, `quality`, `engineering`

## Data Model

### System
- Unique name requirement
- Status tracking (active/maintenance/offline)
- Type classification (production/testing/development)
- Location and capacity metadata
- Cascading delete to related capabilities

### Capability
- Belongs to a parent System (foreign key relationship)
- Category classification for organizational purposes  
- Version tracking and criticality flags
- Auto-populated system_name in responses

### Personnel
- Unique employee_id and email constraints
- Role and department classifications
- Skills and certifications as JSON arrays
- Phone and contact information

## Sample Data

The application includes realistic seed data:
- 4 manufacturing systems across different types and locations
- 5 capabilities spanning automation, quality, monitoring, and control
- 5 personnel members across various roles and departments

## Architecture

- **FastAPI**: Modern Python web framework with automatic OpenAPI generation
- **In-Memory Storage**: Dict-based storage for development and testing
- **Pydantic V2**: Request/response validation and serialization
- **Docker**: Production-ready containerization

## Environment Variables

- `APP_BASE_PATH` - Base path for deployment behind reverse proxy (optional)