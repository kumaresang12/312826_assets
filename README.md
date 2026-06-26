# React Migration Tracker API

API for tracking Angular to React component migration progress, including components, migration tasks, and performance metrics.

## Features

- Track components being migrated from Angular to React
- Manage migration tasks with assignees and due dates
- Record performance metrics (LCP, FID, CLS, TTI, bundle size, test coverage)
- Dashboard summary with aggregated statistics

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
docker build -t react-migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 react-migration-tracker
```

## API Endpoints

### Components
- `GET /api/v1/components` - List all components
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component by ID
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Tasks
- `GET /api/v1/tasks` - List all tasks
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{id}` - Get task by ID
- `PUT /api/v1/tasks/{id}` - Update a task
- `DELETE /api/v1/tasks/{id}` - Delete a task

### Metrics
- `GET /api/v1/metrics` - List all metrics
- `POST /api/v1/metrics` - Record a new metric
- `DELETE /api/v1/metrics/{id}` - Delete a metric

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary

### Health
- `GET /api/v1/health` - Health check endpoint

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses in-memory storage. Data will be reset when the application restarts. Sample data is seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)