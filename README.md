# Migration Validation Platform API

API for managing Java-to-Go migration validation, parallel runs, and compliance tracking.

## Features

- **Service Management**: Track services through migration lifecycle (development → testing → parallel_run → production → deprecated)
- **Parallel Runs**: Execute and monitor parallel testing between Java and Go implementations
- **Compliance Checks**: Manage security, performance, code review, and business signoff requirements
- **Dashboard Stats**: View migration progress and health metrics

## Quick Start

### Development Setup

1. **Clone and install dependencies**:
   ```bash
   git clone <repository>
   cd migration-validation-platform
   pip install -r requirements.txt
   ```

2. **Run the application**:
   ```bash
   python app.py
   ```

3. **Access the API**:
   - API: http://localhost:8000/api/v1
   - Health check: http://localhost:8000/api/v1/health
   - Interactive docs: http://localhost:8000/docs

### Docker Deployment

```bash
docker build -t migration-validation-platform .
docker run -p 8000:8000 migration-validation-platform
```

## API Endpoints

### Services
- `GET /api/v1/services` - List services with filtering and pagination
- `POST /api/v1/services` - Create a new service
- `GET /api/v1/services/{id}` - Get service details
- `PUT /api/v1/services/{id}` - Update service
- `DELETE /api/v1/services/{id}` - Delete service (cascades to related records)

### Parallel Runs
- `GET /api/v1/parallel-runs` - List parallel runs with filtering
- `POST /api/v1/parallel-runs` - Start a new parallel run
- `GET /api/v1/parallel-runs/{id}` - Get parallel run details
- `PUT /api/v1/parallel-runs/{id}` - Update parallel run status

### Compliance Checks
- `GET /api/v1/compliance-checks` - List compliance checks with filtering
- `POST /api/v1/compliance-checks` - Create a new compliance check
- `GET /api/v1/compliance-checks/{id}` - Get compliance check details
- `PUT /api/v1/compliance-checks/{id}` - Update compliance check

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration statistics and metrics

## Data Models

### Service
- **Technologies**: `java`, `go`
- **Statuses**: `development`, `testing`, `parallel_run`, `production`, `deprecated`
- **Fields**: name (unique), description, repository_url, test_coverage (0-100)

### Parallel Run
- **Statuses**: `pending`, `running`, `completed`, `failed`
- **Fields**: java_endpoint, go_endpoint, test_data_size, timeout_seconds
- **Metrics**: success_rate, avg_latency_ms, data_consistency_score

### Compliance Check
- **Types**: `security`, `performance`, `code_review`, `functional_test`, `operational_readiness`, `business_signoff`
- **Statuses**: `pending`, `in_progress`, `passed`, `failed`, `waived`
- **Fields**: assignee, due_date, notes, evidence_url

## Business Logic

- Service names must be unique across all services
- Test coverage defaults to 0% if not specified
- Parallel run names auto-generate as "Run-{timestamp}" if not provided
- Compliance check completed_date auto-sets when status changes to passed/failed/waived
- Deleting a service cascades to delete all related parallel runs and compliance checks
- Dashboard completion rate = (production services / total services) × 100

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for deployment (optional)
- `DEBUG` - Enable debug mode (default: false)

## Sample Data

The application includes seed data with:
- 4 sample services across different migration stages
- 2 parallel runs for testing validation
- 4 compliance checks covering security, performance, code review, and business signoff

All data is stored in-memory and resets on application restart.