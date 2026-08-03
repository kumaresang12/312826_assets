# Migration Tracker API

API for tracking Angular to React migration phases, modules, and test coverage.

## Features

- **Phases**: Track migration phases with planned/actual dates and status
- **Modules**: Manage individual modules being migrated with priority and test coverage
- **Test Runs**: Record test execution results for each module
- **Dashboard**: View aggregated statistics across the migration project

## Quick Start

### Local Development

1. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the server:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

Build and run with Docker:

```bash
docker build -t migration-tracker .
docker run -p 8000:8000 migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Phases
- `GET /api/v1/phases` - List all phases
- `POST /api/v1/phases` - Create a new phase
- `GET /api/v1/phases/{phase_id}` - Get phase details
- `PUT /api/v1/phases/{phase_id}` - Update a phase
- `DELETE /api/v1/phases/{phase_id}` - Delete a phase

### Modules
- `GET /api/v1/modules` - List all modules (with pagination)
- `POST /api/v1/modules` - Create a new module
- `GET /api/v1/modules/{module_id}` - Get module details
- `PUT /api/v1/modules/{module_id}` - Update a module
- `DELETE /api/v1/modules/{module_id}` - Delete a module

### Test Runs
- `GET /api/v1/test-runs` - List all test runs (with pagination)
- `POST /api/v1/test-runs` - Record a new test run
- `GET /api/v1/test-runs/{test_run_id}` - Get test run details
- `DELETE /api/v1/test-runs/{test_run_id}` - Delete a test run

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration statistics

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Phase Status Values
- `not_started`
- `in_progress`
- `completed`
- `blocked`

### Module Status Values
- `pending`
- `migrating`
- `testing`
- `completed`
- `rolled_back`

### Module Priority Values
- `low`
- `medium`
- `high`
- `critical`

### Test Types
- `unit`
- `integration`
- `e2e`
- `visual`
- `accessibility`
- `performance`

### Test Run Results
- `passed` - All tests passed (failed_tests = 0)
- `failed` - One or more tests failed
- `skipped` - All tests were skipped