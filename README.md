# Playwright to Selenium Migration API

API for managing test migration from Playwright to Selenium framework.

## Features

- Manage Playwright source tests
- Create and maintain page object components
- Track migrated Selenium tests
- Record and analyze test executions
- Track migration defects with SLA management
- Validate parity between Playwright and Selenium test results
- Manage team members and training progress
- Maintain migration documentation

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

Or using uvicorn directly:

```bash
uvicorn src.main:app --host 0.0.0.0 --port 8000 --reload
```

### Docker

Build and run with Docker:

```bash
docker build -t migration-api .
docker run -p 8000:8000 migration-api
```

## API Documentation

Once running, access the interactive API documentation at:

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Playwright Tests
- `GET /api/v1/playwright-tests` - List all Playwright tests
- `POST /api/v1/playwright-tests` - Create a new Playwright test
- `POST /api/v1/playwright-tests/import-batch` - Batch import tests
- `GET /api/v1/playwright-tests/{id}` - Get test by ID
- `PUT /api/v1/playwright-tests/{id}` - Update test
- `DELETE /api/v1/playwright-tests/{id}` - Delete test

### Page Objects
- `GET /api/v1/page-objects` - List all page objects
- `POST /api/v1/page-objects` - Create a new page object
- `GET /api/v1/page-objects/{id}` - Get page object by ID
- `PUT /api/v1/page-objects/{id}` - Update page object
- `DELETE /api/v1/page-objects/{id}` - Delete page object

### Selenium Tests
- `GET /api/v1/selenium-tests` - List all Selenium tests
- `POST /api/v1/selenium-tests` - Create a new Selenium test
- `GET /api/v1/selenium-tests/{id}` - Get test by ID
- `PUT /api/v1/selenium-tests/{id}` - Update test
- `DELETE /api/v1/selenium-tests/{id}` - Delete test

### Test Executions
- `GET /api/v1/test-executions` - List all executions
- `POST /api/v1/test-executions` - Record a test execution
- `GET /api/v1/test-executions/{id}` - Get execution by ID
- `DELETE /api/v1/test-executions/{id}` - Delete execution

### Defects
- `GET /api/v1/defects` - List all defects
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{id}` - Get defect by ID
- `PUT /api/v1/defects/{id}` - Update defect
- `DELETE /api/v1/defects/{id}` - Delete defect

### Parity Validations
- `GET /api/v1/parity-validations` - List all validations
- `POST /api/v1/parity-validations` - Create a validation
- `GET /api/v1/parity-validations/{id}` - Get validation by ID
- `DELETE /api/v1/parity-validations/{id}` - Delete validation

### Team Members
- `GET /api/v1/team-members` - List all team members
- `POST /api/v1/team-members` - Add a team member
- `GET /api/v1/team-members/{id}` - Get member by ID
- `PUT /api/v1/team-members/{id}` - Update member
- `DELETE /api/v1/team-members/{id}` - Remove member

### Documentation
- `GET /api/v1/documentation` - List all documentation
- `POST /api/v1/documentation` - Create documentation
- `GET /api/v1/documentation/{id}` - Get doc by ID
- `PUT /api/v1/documentation/{id}` - Update documentation
- `DELETE /api/v1/documentation/{id}` - Delete documentation

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration statistics
- `GET /api/v1/dashboard/migration-progress` - Get progress by category
- `GET /api/v1/dashboard/quality-metrics` - Get quality metrics over time

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)

## Data Storage

This application uses in-memory storage. Data will be reset when the application restarts. Sample seed data is automatically loaded on startup.

## License

MIT