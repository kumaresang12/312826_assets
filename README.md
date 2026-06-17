# Cloud Migration Tracker API

API for managing phased cloud migration of applications following defined wave sequences.

## Features

- **Wave Management**: Create and manage migration waves with sequence ordering
- **Application Tracking**: Track applications through migration lifecycle
- **Execution Records**: Record and monitor migration execution attempts
- **Dashboard**: View aggregated migration statistics

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`.

### Using Docker

1. Build the image:
```bash
docker build -t cloud-migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 cloud-migration-tracker
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Waves
- `GET /api/v1/waves` - List all migration waves
- `POST /api/v1/waves` - Create a new wave
- `GET /api/v1/waves/{wave_id}` - Get wave by ID
- `PUT /api/v1/waves/{wave_id}` - Update a wave
- `DELETE /api/v1/waves/{wave_id}` - Delete a wave

### Applications
- `GET /api/v1/applications` - List all applications
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{application_id}` - Get application by ID
- `PUT /api/v1/applications/{application_id}` - Update an application
- `DELETE /api/v1/applications/{application_id}` - Delete an application

### Executions
- `GET /api/v1/executions` - List all executions
- `POST /api/v1/executions` - Start a new execution
- `GET /api/v1/executions/{execution_id}` - Get execution by ID
- `PUT /api/v1/executions/{execution_id}` - Update an execution
- `DELETE /api/v1/executions/{execution_id}` - Delete an execution

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary

## Data Model

### Wave
Migration waves represent phases in the cloud migration process.

- `id`: Unique identifier (UUID)
- `name`: Wave name (unique, max 100 chars)
- `description`: Optional description (max 500 chars)
- `sequence_number`: Order in migration sequence (unique, positive integer)
- `status`: planned | in_progress | completed | cancelled
- `start_date`: Optional planned start date
- `end_date`: Optional planned end date
- `application_count`: Number of applications in this wave

### Application
Applications being tracked for migration.

- `id`: Unique identifier (UUID)
- `name`: Application name (max 150 chars)
- `description`: Optional description (max 1000 chars)
- `environment`: development | staging | production
- `status`: not_started | in_progress | migrated | failed | rolled_back
- `wave_id`: Optional reference to migration wave
- `owner`: Optional owner name
- `source_infrastructure`: Current infrastructure
- `target_infrastructure`: Target cloud infrastructure
- `scheduled_date`: Optional scheduled migration date

### Execution
Migration execution records tracking individual migration attempts.

- `id`: Unique identifier (UUID)
- `execution_number`: Auto-generated identifier (EXE-NNN)
- `application_id`: Reference to application
- `status`: pending | running | success | failed | rolled_back
- `started_at`: Execution start timestamp
- `completed_at`: Execution completion timestamp
- `notes`: Optional execution notes
- `error_message`: Optional error details

## Environment Variables

- `APP_BASE_PATH`: Optional base path for reverse proxy setups (default: empty)