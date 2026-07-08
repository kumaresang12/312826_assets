# Test Migration Management API

API for managing Playwright test suite migration from JavaScript to TypeScript across monorepo packages.

## Features

- **Package Management**: Track monorepo packages and their migration status
- **Test File Tracking**: Monitor individual test files and their migration progress
- **Migration Orchestration**: Start and monitor TypeScript migration processes
- **Dashboard Statistics**: View overall migration progress and success rates
- **Framework Support**: Handle Playwright, Jest, and Vitest test frameworks

## Quick Start

### Using Python

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

### Using Docker

```bash
# Build the image
docker build -t test-migration-api .

# Run the container
docker run -p 8000:8000 test-migration-api
```

## API Documentation

Once running, visit:
- **Interactive API Docs**: `http://localhost:8000/docs`
- **ReDoc Documentation**: `http://localhost:8000/redoc`

## Key Endpoints

### Packages
- `GET /api/v1/packages` - List all packages with filtering and pagination
- `POST /api/v1/packages` - Create a new package
- `GET /api/v1/packages/{id}` - Get package details
- `PUT /api/v1/packages/{id}` - Update package
- `DELETE /api/v1/packages/{id}` - Delete package

### Test Files
- `GET /api/v1/test-files` - List test files with filtering
- `GET /api/v1/test-files/{id}` - Get test file details
- `PUT /api/v1/test-files/{id}` - Update test file status

### Migrations
- `POST /api/v1/packages/{package_id}/migration` - Start migration
- `GET /api/v1/migrations` - List migration history
- `GET /api/v1/migrations/{id}` - Get migration details

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration statistics

## Data Model

### Package
- Represents a monorepo package with test files
- Tracks migration status: `pending`, `in_progress`, `completed`, `failed`
- Supports priority levels: `low`, `medium`, `high`
- Auto-detects test framework from path structure

### Test File
- Individual test files within packages
- Status: `js` (JavaScript), `ts` (TypeScript), `migrating`, `failed`
- Supports Playwright, Jest, and Vitest frameworks
- Tracks migration errors and completion time

### Migration
- Migration process records for packages
- Tracks progress, file counts, and completion status
- Links to parent package for historical tracking

## Business Logic

### Framework Detection
- `.spec.js/.spec.ts` files → Playwright
- Files in `__tests__/` with `.test.ts` → Jest
- Other test files → Vitest

### Success Rate Calculation
- Package success rate = (migrated files / total files) × 100
- Overall success rate aggregates across all packages

### Migration Process
1. Validates package exists and is not already migrating
2. Creates migration record with file counts
3. Updates package status to `in_progress`
4. Tracks individual file migration progress
5. Updates package status based on completion results

## Environment Variables

- `APP_BASE_PATH`: Optional base path for deployment (default: empty)

## Development

The application uses an in-memory data store with sample data for quick development and testing. In production, you would typically replace this with a persistent database.

### Sample Data

The application includes sample data for:
- 4 sample packages (auth-service, payment-gateway, user-management, notification-service)
- 5 test files across different frameworks and migration states
- 1 completed migration record

### Architecture

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **In-Memory Store**: Simple dict-based storage for development
- **Docker**: Containerized deployment