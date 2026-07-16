# API Testing Framework Management API

A REST API for managing test suites, test execution results, and framework configuration for API testing workflows.

## Features

- **Test Suite Management**: Create, update, and manage test suites for different service types
- **Test Execution Tracking**: Track test execution results across environments
- **Framework Configuration**: Manage testing framework settings and integrations
- **Dashboard Analytics**: View testing statistics and execution history
- **In-Memory Storage**: Fast, lightweight storage for development and testing

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t api-testing-framework .
docker run -p 8000:8000 api-testing-framework
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, visit:
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **OpenAPI JSON**: `http://localhost:8000/openapi.json`

## API Endpoints

### Test Suites
- `GET /api/v1/test-suites` - List test suites with filtering and pagination
- `POST /api/v1/test-suites` - Create a new test suite
- `GET /api/v1/test-suites/{id}` - Get test suite details
- `PUT /api/v1/test-suites/{id}` - Update test suite
- `DELETE /api/v1/test-suites/{id}` - Delete test suite

### Test Executions
- `GET /api/v1/test-executions` - List test execution history
- `POST /api/v1/test-executions` - Start a new test execution
- `GET /api/v1/test-executions/{id}` - Get execution details
- `PATCH /api/v1/test-executions/{id}` - Update execution status

### Framework Configuration
- `GET /api/v1/framework-configs` - List framework configurations
- `POST /api/v1/framework-configs` - Create configuration
- `GET /api/v1/framework-configs/{id}` - Get configuration details
- `PUT /api/v1/framework-configs/{id}` - Update configuration
- `DELETE /api/v1/framework-configs/{id}` - Delete configuration

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Health Check
- `GET /api/v1/health` - Service health status

## Test Types

The API supports four types of test suites:
- **Functional**: End-to-end functional testing
- **Contract**: API contract and schema validation
- **Performance**: Load and performance testing
- **Reliability**: Reliability and chaos testing

## Environments

Tests can be executed across multiple environments:
- **dev**: Development environment
- **staging**: Staging environment  
- **production**: Production environment

## Configuration Types

Framework configurations support different types:
- **timeout**: Request and connection timeout settings
- **retry**: Retry policies and backoff strategies
- **threshold**: Performance and reliability thresholds
- **integration**: External service integrations (Slack, etc.)

## Sample Data

The application includes sample test suites, executions, and configurations for demonstration purposes. This data is automatically created when the application starts if no data exists.

## Environment Variables

- `APP_BASE_PATH`: Base path for the application (default: "")
- `DEBUG`: Enable debug mode (default: false)
- `ALLOWED_ORIGINS`: CORS allowed origins (default: "*")

## Architecture

- **FastAPI**: Modern Python web framework with automatic API documentation
- **Pydantic**: Data validation and serialization using Python type hints
- **In-Memory Storage**: Simple dict-based storage for fast development and testing
- **Uvicorn**: ASGI server for production deployment

## Development

### Project Structure

```
src/
├── __init__.py
├── main.py              # FastAPI application and startup
├── schemas.py           # Pydantic models for request/response
├── routes/
│   ├── __init__.py
│   └── api.py          # API route handlers
├── services/
│   ├── __init__.py
│   └── core.py         # Business logic and data operations
├── database.py         # In-memory storage management
└── models.py           # Data model definitions
```

### Adding New Features

1. Define Pydantic schemas in `schemas.py`
2. Add business logic functions in `services/core.py`
3. Create API routes in `routes/api.py`
4. Update the entity keys in `models.py` if needed

## License

This project is licensed under the MIT License.