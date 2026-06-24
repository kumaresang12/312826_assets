# Java to Python Migration Tracker API

API for managing Java microservice to Python conversion projects, tracking migration progress, and recording performance benchmark results.

## Features

- **Service Management**: Track Java microservices being migrated to Python
- **Benchmark Recording**: Record and compare performance metrics between Java and Python versions
- **Cutover Management**: Manage cutover requests and approvals for production deployment
- **Dashboard Statistics**: View aggregated migration progress and statistics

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
docker build -t migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Services
- `GET /api/v1/services` - List all services (with filtering, sorting, pagination)
- `POST /api/v1/services` - Create a new service
- `GET /api/v1/services/{service_id}` - Get service details
- `PUT /api/v1/services/{service_id}` - Update a service
- `DELETE /api/v1/services/{service_id}` - Delete a service

### Benchmarks
- `GET /api/v1/benchmarks` - List all benchmarks
- `POST /api/v1/benchmarks` - Create a new benchmark
- `GET /api/v1/benchmarks/{benchmark_id}` - Get benchmark details
- `PUT /api/v1/benchmarks/{benchmark_id}` - Update a benchmark
- `DELETE /api/v1/benchmarks/{benchmark_id}` - Delete a benchmark

### Cutovers
- `GET /api/v1/cutovers` - List all cutover requests
- `POST /api/v1/cutovers` - Create a cutover request
- `GET /api/v1/cutovers/{cutover_id}` - Get cutover details
- `PUT /api/v1/cutovers/{cutover_id}` - Update a cutover
- `DELETE /api/v1/cutovers/{cutover_id}` - Delete a cutover

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Service Statuses

- `pending` - Migration not started
- `in_progress` - Migration underway
- `converted` - Code conversion complete
- `testing` - Testing in progress
- `approved` - Approved for deployment
- `deployed` - Deployed to production

## Benchmark Test Types

- `load` - Load testing
- `stress` - Stress testing
- `latency` - Latency measurement
- `throughput` - Throughput measurement

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`