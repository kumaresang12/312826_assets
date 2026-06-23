# Forecast Management System API

API for managing business forecasts, forecast versions, and testing/validation workflows.

## Features

- **Forecasts**: Create, read, update, and delete business forecasts
- **Forecast Versions**: Track multiple versions of each forecast with variance calculations
- **Test Cases**: Manage test cases for validating forecasts
- **Dashboard**: View summary statistics and recent activity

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
docker build -t forecast-management-system .
```

2. Run the container:
```bash
docker run -p 8000:8000 forecast-management-system
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Forecasts
- `GET /api/v1/forecasts` - List all forecasts (with filtering and pagination)
- `POST /api/v1/forecasts` - Create a new forecast
- `GET /api/v1/forecasts/{forecast_id}` - Get a forecast by ID
- `PUT /api/v1/forecasts/{forecast_id}` - Update a forecast
- `DELETE /api/v1/forecasts/{forecast_id}` - Delete a forecast

### Forecast Versions
- `GET /api/v1/forecasts/{forecast_id}/versions` - List versions for a forecast
- `POST /api/v1/forecasts/{forecast_id}/versions` - Create a new version
- `GET /api/v1/forecast-versions/{version_id}` - Get a version by ID
- `PUT /api/v1/forecast-versions/{version_id}` - Update a version
- `DELETE /api/v1/forecast-versions/{version_id}` - Delete a version

### Test Cases
- `GET /api/v1/test-cases` - List all test cases (with filtering and pagination)
- `POST /api/v1/test-cases` - Create a new test case
- `GET /api/v1/test-cases/{test_case_id}` - Get a test case by ID
- `PUT /api/v1/test-cases/{test_case_id}` - Update a test case
- `DELETE /api/v1/test-cases/{test_case_id}` - Delete a test case
- `POST /api/v1/test-cases/{test_case_id}/execute` - Execute a test case

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

## API Documentation

Once running, access the interactive API documentation:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses an in-memory data store. Data is seeded with sample records on startup and will be reset when the application restarts.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)