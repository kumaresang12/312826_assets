# Migration Dashboard API

Angular to React migration project management dashboard API built with FastAPI.

## Features

- **Component Management**: Track Angular components and their React migration status
- **Module Organization**: Manage modules across different microfrontends
- **Test Suite Tracking**: Monitor unit, integration, and E2E test coverage
- **Dashboard Analytics**: View migration progress and statistics
- **In-Memory Storage**: Fast development setup with no database dependencies

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run
docker build -t migration-dashboard .
docker run -p 8000:8000 migration-dashboard
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

- **API Documentation**: http://localhost:8000/docs
- **Health Check**: http://localhost:8000/api/v1/health

## API Endpoints

### Components
- `GET /api/v1/components` - List components with filtering and pagination
- `POST /api/v1/components` - Create new component
- `GET /api/v1/components/{id}` - Get component details
- `PUT /api/v1/components/{id}` - Update component
- `DELETE /api/v1/components/{id}` - Delete component

### Modules
- `GET /api/v1/modules` - List modules with filtering and pagination
- `POST /api/v1/modules` - Create new module
- `GET /api/v1/modules/{id}` - Get module details
- `PUT /api/v1/modules/{id}` - Update module
- `DELETE /api/v1/modules/{id}` - Delete module

### Test Suites
- `GET /api/v1/test-suites` - List test suites with filtering and pagination
- `POST /api/v1/test-suites` - Create new test suite
- `GET /api/v1/test-suites/{id}` - Get test suite details
- `PUT /api/v1/test-suites/{id}` - Update test suite
- `DELETE /api/v1/test-suites/{id}` - Delete test suite

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration statistics and progress

## Data Model

### Component
- Migration status tracking (pending, in_progress, completed, blocked)
- Priority levels (P1, P2, P3)
- Complexity assessment (low, medium, high)
- Memory leak and OnPush change detection flags
- File path mapping from Angular to React

### Module
- Microfrontend categorization (Auth, Dashboard, Policy, Claims, Admin)
- Bundle size tracking and optimization targets
- Component count and migration status
- File path mapping for module structure

### Test Suite
- Test type classification (unit, integration, e2e)
- Coverage percentage and test counts
- Framework specification
- Component association

## Configuration

Environment variables can be set in `.env` file:

```bash
# Application base path for deployment
APP_BASE_PATH=/migration-dashboard

# Development mode
DEBUG=true
```

## Sample Data

The application includes realistic sample data:
- 5 components across Auth, Dashboard, and Policy modules
- 3 modules representing different microfrontends
- 5 test suites with varying coverage and status
- Dashboard statistics showing migration progress

## Development

The application uses:
- **FastAPI** for the REST API framework
- **Pydantic** for request/response validation
- **In-memory storage** for development simplicity
- **Uvicorn** as the ASGI server

For production deployment, consider:
- Adding persistent database storage
- Implementing authentication and authorization
- Adding rate limiting and monitoring
- Setting up proper logging and error tracking