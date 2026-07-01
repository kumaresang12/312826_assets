# C++ Migration Tracker API

API for tracking C to C++23 migration progress, managing subsystems, test coverage, and build configurations.

## Features

- **Subsystem Management**: Track migration progress of individual subsystems across different layers (I/O, Device, Network)
- **Test Suite Tracking**: Monitor test coverage and execution status for each subsystem
- **Build Configurations**: Manage different compiler and C++ standard configurations
- **Dashboard Statistics**: Get aggregated metrics for migration progress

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
docker build -t cpp-migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 cpp-migration-tracker
```

## API Endpoints

### Subsystems
- `GET /api/v1/subsystems` - List all subsystems
- `POST /api/v1/subsystems` - Create a new subsystem
- `GET /api/v1/subsystems/{id}` - Get subsystem by ID
- `PUT /api/v1/subsystems/{id}` - Update a subsystem
- `DELETE /api/v1/subsystems/{id}` - Delete a subsystem

### Test Suites
- `GET /api/v1/test-suites` - List all test suites
- `POST /api/v1/test-suites` - Create a new test suite
- `GET /api/v1/test-suites/{id}` - Get test suite by ID
- `PUT /api/v1/test-suites/{id}` - Update a test suite
- `DELETE /api/v1/test-suites/{id}` - Delete a test suite
- `POST /api/v1/test-suites/{id}/run` - Execute a test suite

### Build Configurations
- `GET /api/v1/build-configs` - List all build configurations
- `POST /api/v1/build-configs` - Create a new build configuration
- `GET /api/v1/build-configs/{id}` - Get build configuration by ID
- `PUT /api/v1/build-configs/{id}` - Update a build configuration
- `DELETE /api/v1/build-configs/{id}` - Delete a build configuration

### Dashboard
- `GET /api/v1/dashboard/stats` - Get aggregated statistics

### Health
- `GET /api/v1/health` - Health check endpoint

## API Documentation

Once the server is running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path for reverse proxy setups | (empty) |

## Data Model

### Subsystem
- Layers: `io`, `device`, `network`
- Statuses: `pending`, `in_progress`, `completed`, `blocked`

### Test Suite
- Types: `unit`, `integration`, `performance`, `memory_safety`
- Statuses: `passing`, `failing`, `skipped`, `not_run`

### Build Configuration
- Compilers: `clang`, `gcc`, `msvc`
- C++ Standards: `cpp20`, `cpp23`