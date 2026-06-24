# Migration Wave Planner API

API for managing PHP-to-Python migration waves, tracking application bundles, and monitoring migration execution progress.

## Features

- **Waves Management**: Create, update, and track migration waves with scheduling
- **Bundle Tracking**: Manage application bundles assigned to each wave
- **Execution Monitoring**: Track migration execution progress and results
- **Dashboard**: View aggregated statistics and overall migration progress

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

The API will be available at `http://localhost:8000`.

### Docker

1. Build the image:
```bash
docker build -t migration-wave-planner .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-wave-planner
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Waves
- `GET /api/v1/waves` - List all migration waves
- `POST /api/v1/waves` - Create a new wave
- `GET /api/v1/waves/{wave_id}` - Get wave details
- `PUT /api/v1/waves/{wave_id}` - Update a wave
- `DELETE /api/v1/waves/{wave_id}` - Delete a wave

### Bundles
- `GET /api/v1/bundles` - List all application bundles
- `POST /api/v1/bundles` - Create a new bundle
- `GET /api/v1/bundles/{bundle_id}` - Get bundle details
- `PUT /api/v1/bundles/{bundle_id}` - Update a bundle
- `DELETE /api/v1/bundles/{bundle_id}` - Delete a bundle

### Executions
- `GET /api/v1/executions` - List all executions
- `POST /api/v1/executions` - Start a new execution
- `GET /api/v1/executions/{execution_id}` - Get execution details
- `DELETE /api/v1/executions/{execution_id}` - Cancel an execution

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration statistics

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Wave Status
- `planned` - Wave is scheduled but not started
- `in_progress` - Wave is currently active
- `completed` - Wave has finished
- `on_hold` - Wave is temporarily paused

### Bundle Status
- `pending` - Not yet started
- `migrating` - Currently being migrated
- `testing` - In testing phase
- `deployed` - Successfully deployed
- `rolled_back` - Rolled back due to issues

### Execution Status
- `queued` - Waiting to start
- `running` - Currently executing
- `passed` - Completed successfully
- `failed` - Completed with errors
- `cancelled` - Manually cancelled

### Complexity Levels
- `low` - Simple migration
- `medium` - Moderate complexity
- `high` - Complex migration
- `critical` - Mission-critical service

### Migration Approaches
- `strangler` - Gradual replacement pattern
- `parallel_run` - Run both systems simultaneously
- `big_bang` - Complete cutover at once