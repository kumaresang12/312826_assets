# Test Management System API

API for managing test cases, test executions, and quality metrics for software testing workflows.

## Features

- **Test Suites**: Organize test cases into logical groupings
- **Test Cases**: Define detailed test cases with steps, preconditions, and expected results
- **Test Executions**: Record execution results with duration, environment, and notes
- **Dashboard**: View aggregated quality metrics and recent execution history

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

3. Access the API at http://localhost:8000

### Docker

1. Build the image:
```bash
docker build -t test-management-system .
```

2. Run the container:
```bash
docker run -p 8000:8000 test-management-system
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Test Suites
- `GET /api/v1/test-suites` - List all test suites (with search, filter, sort, pagination)
- `POST /api/v1/test-suites` - Create a new test suite
- `GET /api/v1/test-suites/{id}` - Get a test suite by ID
- `PUT /api/v1/test-suites/{id}` - Update a test suite
- `DELETE /api/v1/test-suites/{id}` - Delete a test suite (cascades to test cases)

### Test Cases
- `GET /api/v1/test-cases` - List all test cases (with filters for suite, priority, type)
- `POST /api/v1/test-cases` - Create a new test case
- `GET /api/v1/test-cases/{id}` - Get a test case by ID
- `PUT /api/v1/test-cases/{id}` - Update a test case
- `DELETE /api/v1/test-cases/{id}` - Delete a test case (cascades to executions)

### Test Executions
- `GET /api/v1/test-executions` - List all executions (with date range filters)
- `POST /api/v1/test-executions` - Record a new execution
- `GET /api/v1/test-executions/{id}` - Get an execution by ID
- `DELETE /api/v1/test-executions/{id}` - Delete an execution

### Dashboard
- `GET /api/v1/dashboard/summary` - Get aggregated quality metrics

## Data Model

### Test Suite
- Unique name, description, status (active/archived/draft)
- Tracks test case count

### Test Case
- Auto-generated number (TC-001, TC-002, etc.)
- Title, description, preconditions, steps, expected result
- Priority (critical/high/medium/low)
- Type (unit/integration/functional/performance/acceptance)

### Test Execution
- Auto-generated number (EX-001, EX-002, etc.)
- Result (passed/failed/blocked/skipped)
- Duration, executed by, environment, notes, execution timestamp

## API Documentation

Interactive API documentation available at:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc