# Calculator History API

A FastAPI-based calculator application with calculation history and preferences management.

## Features

- **Calculation History**: Record and manage calculation operations (addition, subtraction, multiplication, division)
- **Preferences Management**: Customize calculator behavior and appearance settings
- **Statistics**: Get insights into calculation usage patterns
- **Error Handling**: Graceful handling of division by zero and other calculation errors
- **Filtering & Pagination**: Filter calculations by operation type, error status, with pagination support

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Calculations
- `GET /api/v1/calculations` - List calculations with filtering and pagination
- `POST /api/v1/calculations` - Record a new calculation
- `GET /api/v1/calculations/{id}` - Get specific calculation
- `DELETE /api/v1/calculations/{id}` - Delete calculation
- `DELETE /api/v1/calculations/clear` - Clear all calculations

### Preferences
- `GET /api/v1/preferences` - Get calculator preferences
- `PUT /api/v1/preferences` - Update preferences

### Statistics
- `GET /api/v1/stats` - Get calculation statistics

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t calculator-api .
docker run -p 8000:8000 calculator-api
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

- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

## Data Models

### Calculation
- Records mathematical operations with operands, operation type, and results
- Tracks errors (e.g., division by zero)
- Includes human-readable expressions
- Timestamped for history tracking

### Preferences
- Decimal places (0-10)
- Display mode (standard/scientific)
- History saving toggle
- Sound settings
- Theme (dark/light)
- Auto-clear errors option

## Query Parameters

### Calculations List
- `operation_type`: Filter by operation (addition, subtraction, multiplication, division)
- `has_error`: Filter by error status (true/false)
- `page`: Page number (default: 1)
- `page_size`: Items per page (default: 20, max: 100)
- `sort_by`: Sort field (created_at, operand1, operand2, result)
- `order`: Sort order (asc/desc, default: desc)

### Statistics
- `period`: Time period (today, week, month, year, all)

## Sample Data

The application comes with sample calculation history and default preferences for testing and demonstration purposes.

## Environment Variables

- `APP_BASE_PATH`: Base path for the application (optional, for reverse proxy setups)

## Architecture

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: Simple dict-based storage for development/demo
- **Uvicorn**: ASGI server for production deployment