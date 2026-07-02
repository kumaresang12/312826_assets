# Migration Management API

API for managing PHP to Jakarta EE migration project components, test cases, and execution tracking.

## Features

- **Component Management**: Track migration components across 7 waves with status, priority, and assignment
- **Test Case Management**: Create and manage unit, integration, API, performance, security, and E2E tests
- **Execution Tracking**: Monitor test execution runs with detailed metrics and coverage reporting
- **Filtering & Pagination**: Advanced filtering by wave, status, type, priority, and date ranges
- **In-Memory Storage**: Fast development setup with no database dependencies

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run
docker build -t migration-api .
docker run -p 8000:8000 migration-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **Interactive API Docs**: `http://localhost:8000/docs`
- **OpenAPI Schema**: `http://localhost:8000/openapi.json`
- **Health Check**: `http://localhost:8000/api/v1/health`

## Core Entities

### Components
Migration components represent individual pieces of the PHP to Jakarta EE migration:
- **Waves 1-7**: Migration timeline phases
- **Types**: api, entity, service, security, async, cache
- **Status**: pending, in_progress, completed, blocked
- **Priority**: critical, high, medium, low

### Tests
Test cases validate migrated components:
- **Types**: unit, integration, api, performance, security, e2e
- **Coverage Tracking**: Expected vs actual coverage percentages
- **Timeout Management**: Configurable execution timeouts (1-3600 seconds)

### Executions
Test execution runs with detailed metrics:
- **Status Tracking**: queued, running, passed, failed, error, timeout
- **Performance Metrics**: Duration, coverage percentage, assertion counts
- **Error Logging**: Detailed error messages and execution logs

## Sample Data

The application includes realistic seed data:
- 4 sample components across different waves and types
- 4 test cases covering various testing scenarios
- 3 execution records with different outcomes

## Configuration

Environment variables (optional):
- `APP_BASE_PATH`: Base path for API routes (default: "")
- `DEBUG`: Enable debug mode (default: false)
- `ENVIRONMENT`: Runtime environment (default: production)

## Project Structure

```
src/
├── main.py              # FastAPI application setup
├── database.py          # In-memory store management
├── models.py            # Entity collection keys
├── schemas.py           # Pydantic request/response models
├── routes/
│   └── api.py          # API route handlers
└── services/
    └── core.py         # Business logic and CRUD operations
```

## Business Rules

- Components must progress through status transitions: pending → in_progress → completed/blocked
- Tests are linked to components via foreign key relationships
- Each test execution creates a new historical record
- Coverage percentages are validated between 0-100%
- Wave constraints ensure proper migration sequencing
- Deletion cascades maintain referential integrity

## Development

The application uses an in-memory dictionary for data storage, making it perfect for development and testing without database setup requirements. All data is seeded automatically on startup and persists for the application lifetime.