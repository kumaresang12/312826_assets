# Code Migration Tracker API

API for tracking Java to Python code migration progress with AI/ML capability integration and validation benchmarks.

## Features

- **Module Management**: Track code modules being migrated from Java to Python
- **Validation Runs**: Compare Java and Python implementation outputs
- **Performance Benchmarks**: Record and compare performance metrics
- **Dashboard Statistics**: Aggregated migration progress overview

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Clone the repository
2. Install dependencies:

```bash
pip install -r requirements.txt
```

3. Run the application:

```bash
python app.py
```

The API will be available at `http://localhost:8000`.

### Using Docker

Build and run the Docker container:

```bash
docker build -t code-migration-tracker .
docker run -p 8000:8000 code-migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Modules
- `GET /api/v1/modules` - List all modules
- `POST /api/v1/modules` - Create a new module
- `GET /api/v1/modules/{module_id}` - Get module by ID
- `PUT /api/v1/modules/{module_id}` - Update a module
- `DELETE /api/v1/modules/{module_id}` - Delete a module

### Validations
- `GET /api/v1/validations` - List all validation runs
- `POST /api/v1/validations` - Trigger a new validation
- `GET /api/v1/validations/{validation_id}` - Get validation by ID
- `DELETE /api/v1/validations/{validation_id}` - Delete a validation

### Benchmarks
- `GET /api/v1/benchmarks` - List all benchmarks
- `POST /api/v1/benchmarks` - Record a new benchmark
- `GET /api/v1/benchmarks/{benchmark_id}` - Get benchmark by ID
- `DELETE /api/v1/benchmarks/{benchmark_id}` - Delete a benchmark

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses an in-memory store for data persistence. All data is reset when the application restarts. Sample data is seeded on startup for demonstration purposes.

## Module Status Values

- `pending` - Not yet started
- `in_progress` - Migration in progress
- `completed` - Migration complete, awaiting validation
- `validated` - Fully validated and verified

## Priority Levels

- `low` - Low priority
- `medium` - Normal priority
- `high` - High priority
- `critical` - Critical priority

## Benchmark Metric Types

- `latency` - Response time measurements
- `throughput` - Processing rate measurements
- `memory` - Memory usage measurements
- `cpu` - CPU utilization measurements