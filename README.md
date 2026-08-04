# Calculator API

A FastAPI-based calculator service with operation history tracking and user preferences management.

## Features

- **Calculator Operations**: Supports add, subtract, multiply, and divide operations
- **History Tracking**: Stores calculation history with filtering and pagination
- **User Preferences**: Manage display preferences like theme, decimal places, and history limits
- **Health Monitoring**: Built-in health check endpoint

## Quick Start

### Local Development

1. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application**:
   ```bash
   python app.py
   ```

3. **Access the API**:
   - API Base URL: http://localhost:8000/api/v1
   - Health Check: http://localhost:8000/api/v1/health
   - API Documentation: http://localhost:8000/docs

### Docker Deployment

1. **Build the image**:
   ```bash
   docker build -t calculator-api .
   ```

2. **Run the container**:
   ```bash
   docker run -p 8000:8000 calculator-api
   ```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Calculations
- `GET /api/v1/calculations` - Get calculation history (with filtering)
- `POST /api/v1/calculations` - Store new calculation
- `GET /api/v1/calculations/{id}` - Get specific calculation
- `DELETE /api/v1/calculations/{id}` - Delete calculation
- `DELETE /api/v1/calculations/clear` - Clear all history

### Preferences
- `GET /api/v1/preferences` - Get user preferences
- `PUT /api/v1/preferences` - Update preferences

## Query Parameters

### Calculations Filtering
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 50, max: 100)
- `operation` - Filter by operation type (add, subtract, multiply, divide)
- `date_from` - Filter from date (YYYY-MM-DD)
- `date_to` - Filter to date (YYYY-MM-DD)

## Configuration

The application supports configuration via environment variables:

- `APP_BASE_PATH` - Base path for deployment behind reverse proxy (optional)

Create a `.env` file from `.env.example` to set these values.

## Data Storage

This application uses in-memory storage for development and testing purposes. All data is stored in Python dictionaries and will be reset when the application restarts.

## Development

The application follows a clean architecture pattern:

- `src/main.py` - FastAPI application setup and static file serving
- `src/routes/api.py` - API route handlers
- `src/services/core.py` - Business logic and data operations
- `src/schemas.py` - Pydantic models for request/response validation
- `src/database.py` - In-memory storage management
- `src/models.py` - Data model definitions

Sample data is automatically created on startup for testing purposes.