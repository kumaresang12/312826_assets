# Migration Tracker API

API for tracking Angular to React migration progress, components, and workflows.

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

### Using Docker

1. Build the image:
```bash
docker build -t migration-tracker-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-tracker-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Workflows
- `GET /api/v1/workflows` - List all workflows (with filtering, sorting, pagination)
- `POST /api/v1/workflows` - Create a new workflow
- `GET /api/v1/workflows/{workflow_id}` - Get a specific workflow
- `PUT /api/v1/workflows/{workflow_id}` - Update a workflow
- `DELETE /api/v1/workflows/{workflow_id}` - Delete a workflow

### Components
- `GET /api/v1/components` - List all components (with filtering, sorting, pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{component_id}` - Get a specific component
- `PUT /api/v1/components/{component_id}` - Update a component
- `DELETE /api/v1/components/{component_id}` - Delete a component

### Defects
- `GET /api/v1/defects` - List all defects (with filtering, sorting, pagination)
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{defect_id}` - Get a specific defect
- `PUT /api/v1/defects/{defect_id}` - Update a defect
- `DELETE /api/v1/defects/{defect_id}` - Delete a defect

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration dashboard statistics

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses in-memory storage. All data is reset when the application restarts. Sample seed data is automatically created on startup.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path for all routes (for reverse proxy setups) | (empty) |