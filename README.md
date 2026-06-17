# Cloud Migration Tracker API

API for managing phased cloud migration of applications following defined wave sequences.

## Features

- **Applications**: Track applications scheduled for cloud migration
- **Waves**: Organize migrations into sequential waves
- **Executions**: Monitor and manage individual migration executions
- **Dashboard**: View aggregated migration statistics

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

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
   ```bash
   docker build -t cloud-migration-tracker .
   ```

2. Run the container:
   ```bash
   docker run -p 8000:8000 cloud-migration-tracker
   ```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Applications
- `GET /api/v1/applications` - List all applications
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{id}` - Get application by ID
- `PUT /api/v1/applications/{id}` - Update an application
- `DELETE /api/v1/applications/{id}` - Delete an application

### Waves
- `GET /api/v1/waves` - List all migration waves
- `POST /api/v1/waves` - Create a new wave
- `GET /api/v1/waves/{id}` - Get wave by ID
- `PUT /api/v1/waves/{id}` - Update a wave
- `DELETE /api/v1/waves/{id}` - Delete a wave

### Executions
- `GET /api/v1/executions` - List migration executions
- `POST /api/v1/executions` - Start a migration execution
- `GET /api/v1/executions/{id}` - Get execution by ID
- `PUT /api/v1/executions/{id}` - Update execution status
- `DELETE /api/v1/executions/{id}` - Cancel and delete execution

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary

## Data Model

### Application
- `id`: UUID (auto-generated)
- `name`: Application name (required)
- `description`: Application description
- `owner`: Application owner (required)
- `target_environment`: development | staging | production
- `status`: pending | in_progress | migrated | failed | rollback
- `priority`: 1-5 (1 = highest)
- `wave_id`: Associated migration wave
- `dependencies`: Application dependencies
- `notes`: Additional notes

### Wave
- `id`: UUID (auto-generated)
- `name`: Wave name (required)
- `description`: Wave description
- `sequence_order`: Order in migration sequence (unique)
- `start_date`: Wave start date
- `end_date`: Wave end date
- `status`: planned | active | completed | cancelled

### Execution
- `id`: UUID (auto-generated)
- `execution_number`: Auto-generated (EXC-001, EXC-002, etc.)
- `application_id`: Associated application
- `wave_id`: Associated wave
- `status`: queued | running | completed | failed | cancelled
- `started_at`: Execution start time
- `completed_at`: Execution completion time
- `error_message`: Error details (if failed)
- `notes`: Additional notes

## Environment Variables

- `APP_BASE_PATH`: Optional base path for all routes (default: empty)

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`