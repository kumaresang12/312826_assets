# Java to Python Migration Tracker API

API for tracking Java-to-Python migration projects, performance benchmarks, and quality gates.

## Features

- **Application Management**: Track migration applications across multiple waves
- **Performance Benchmarks**: Record and compare Java vs Python performance metrics
- **Quality Gates**: Manage go/no-go decisions at key migration milestones
- **Dashboard**: View aggregated migration progress and statistics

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

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Applications
- `GET /api/v1/applications` - List all applications (with filtering, sorting, pagination)
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{id}` - Get application by ID
- `PUT /api/v1/applications/{id}` - Update an application
- `DELETE /api/v1/applications/{id}` - Delete an application

### Benchmarks
- `GET /api/v1/benchmarks` - List all benchmarks
- `POST /api/v1/benchmarks` - Create a new benchmark
- `GET /api/v1/benchmarks/{id}` - Get benchmark by ID
- `PUT /api/v1/benchmarks/{id}` - Update a benchmark
- `DELETE /api/v1/benchmarks/{id}` - Delete a benchmark

### Quality Gates
- `GET /api/v1/quality-gates` - List all quality gates
- `POST /api/v1/quality-gates` - Create a new quality gate
- `GET /api/v1/quality-gates/{id}` - Get quality gate by ID
- `PUT /api/v1/quality-gates/{id}` - Update a quality gate
- `DELETE /api/v1/quality-gates/{id}` - Delete a quality gate

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary

## Query Parameters

### Application List Filters
- `search` - Search by application name (case-insensitive)
- `wave` - Filter by wave number (1-5)
- `status` - Filter by status (not_started, in_progress, dev_complete, cutover_ready, in_hypercare, completed)
- `sort_by` - Sort field (name, wave, status, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (max 100)

### Benchmark List Filters
- `application_id` - Filter by application
- `test_type` - Filter by test type (load, stress, endurance)
- `result` - Filter by result (pass, fail, pending)

### Quality Gate List Filters
- `application_id` - Filter by application
- `gate_type` - Filter by gate type (wave_readiness, dev_completion, pre_cutover, hypercare_closure, handover)
- `decision` - Filter by decision (go, no_go, pending)

## Benchmark SLO Criteria

Benchmarks are automatically evaluated against SLO targets:
- Python P95 response time ≤ 500ms
- Throughput ratio (Python/Java) ≥ 95%
- Python error rate < 0.1%

## API Documentation

Interactive API documentation available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`