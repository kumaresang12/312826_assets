# Migration Dashboard API

API for managing C++ to Python migration projects, tracking service migrations, and monitoring performance benchmarks.

## Features

- **Service Management**: Track services being migrated from C++ to Python
- **Benchmark Tracking**: Record and monitor performance benchmarks
- **Task Management**: Manage migration tasks with priorities and deadlines
- **Dashboard Statistics**: Get aggregated migration progress stats

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the server:
```bash
python app.py
```

Or with uvicorn directly:
```bash
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t migration-dashboard-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-dashboard-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Services
- `GET /api/v1/services` - List all services (with filters, sorting, pagination)
- `POST /api/v1/services` - Create a new service
- `GET /api/v1/services/{service_id}` - Get service details
- `PUT /api/v1/services/{service_id}` - Update a service
- `DELETE /api/v1/services/{service_id}` - Delete a service

### Benchmarks
- `GET /api/v1/benchmarks` - List all benchmarks (with filters)
- `POST /api/v1/benchmarks` - Create a benchmark
- `GET /api/v1/benchmarks/{benchmark_id}` - Get benchmark details
- `DELETE /api/v1/benchmarks/{benchmark_id}` - Delete a benchmark

### Tasks
- `GET /api/v1/tasks` - List all tasks (with filters)
- `POST /api/v1/tasks` - Create a task
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task

### Dashboard
- `GET /api/v1/dashboard/stats` - Get aggregated dashboard statistics

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Query Parameters

### Services List
- `search` - Search by service name
- `status` - Filter by status (pending, in_progress, testing, deployed, rolled_back)
- `sort_by` - Sort field (name, created_at, target_latency_ms)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Benchmarks List
- `service_id` - Filter by service
- `passed` - Filter by pass/fail status
- `sort_by` - Sort field (created_at, p99_latency_ms)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

### Tasks List
- `service_id` - Filter by service
- `status` - Filter by status (todo, in_progress, review, done)
- `priority` - Filter by priority (low, medium, high, critical)
- `search` - Search by title
- `sort_by` - Sort field (created_at, priority, due_date)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

## Data Storage

This API uses an in-memory data store. Data will be reset when the server restarts. Sample data is automatically seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Base path for the API (optional, for reverse proxy setups)