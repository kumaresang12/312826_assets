# API Test Suite Management

API for managing automated test suites, test executions, and environment configurations.

## Features

- **Test Suites**: Create and manage collections of related test cases
- **Test Cases**: Define individual tests with HTTP request details and assertions
- **Executions**: Run test suites against configured environments
- **Environments**: Configure target environments with authentication settings

## Quick Start

### Local Development

1. Create virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the application:
```bash
python app.py
```

4. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t api-test-suite-management .
```

2. Run the container:
```bash
docker run -p 8000:8000 api-test-suite-management
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Test Suites
- `GET /api/v1/test-suites` - List all test suites (with pagination and filtering)
- `POST /api/v1/test-suites` - Create a new test suite
- `GET /api/v1/test-suites/{id}` - Get a test suite by ID
- `PUT /api/v1/test-suites/{id}` - Update a test suite
- `DELETE /api/v1/test-suites/{id}` - Delete a test suite

### Test Cases
- `GET /api/v1/test-cases` - List all test cases (with pagination and filtering)
- `POST /api/v1/test-cases` - Create a new test case
- `GET /api/v1/test-cases/{id}` - Get a test case by ID
- `PUT /api/v1/test-cases/{id}` - Update a test case
- `DELETE /api/v1/test-cases/{id}` - Delete a test case

### Executions
- `GET /api/v1/executions` - List all executions (with pagination and filtering)
- `POST /api/v1/executions` - Start a new test execution
- `GET /api/v1/executions/{id}` - Get an execution by ID
- `POST /api/v1/executions/{id}/abort` - Abort a running execution

### Environments
- `GET /api/v1/environments` - List all environments (with pagination and filtering)
- `POST /api/v1/environments` - Create a new environment
- `GET /api/v1/environments/{id}` - Get an environment by ID
- `PUT /api/v1/environments/{id}` - Update an environment
- `DELETE /api/v1/environments/{id}` - Delete an environment

## Data Model

### Test Suite
- `id`: UUID (auto-generated)
- `name`: Unique name (required, max 200 chars)
- `description`: Description (optional, max 1000 chars)
- `priority`: P0, P1, or P2 (required)
- `status`: active, inactive, or archived
- `tags`: Array of tags (max 10 items)
- `test_case_count`: Computed count of test cases

### Test Case
- `id`: UUID (auto-generated)
- `name`: Test name (required, max 200 chars)
- `test_suite_id`: Reference to test suite (required)
- `test_type`: smoke, health_check, authentication, schema_validation, or functional
- `priority`: P0, P1, or P2 (required)
- `endpoint_url`: Target endpoint (optional)
- `http_method`: GET, POST, PUT, PATCH, or DELETE
- `expected_status_code`: Expected HTTP status (100-599)
- `assertions`: Array of assertion strings (max 20 items)

### Execution
- `id`: UUID (auto-generated)
- `execution_number`: Auto-generated identifier (EXE-NNNN)
- `test_suite_id`: Reference to test suite (required)
- `environment_id`: Reference to environment (required)
- `status`: pending, running, passed, failed, or aborted
- `total_tests`, `passed_tests`, `failed_tests`, `skipped_tests`: Test counts

### Environment
- `id`: UUID (auto-generated)
- `name`: Unique name (required, max 100 chars)
- `environment_type`: dev, qa, staging, or production
- `base_url`: Target URL (required)
- `auth_type`: none, oauth2_client_credentials, or oidc_authorization_code
- `is_active`: Boolean status

## Environment Variables

- `APP_BASE_PATH`: Optional base path prefix for all routes