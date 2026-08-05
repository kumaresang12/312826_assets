# Calculator API

A FastAPI-based calculator service that provides arithmetic operations, calculation history management, and configurable settings.

## Features

- **Arithmetic Operations**: Perform basic calculations (+, -, *, /)
- **Calculation History**: Store and retrieve calculation history with filtering and pagination
- **Settings Management**: Configure decimal places, display length, timeouts, and number formatting
- **Error Handling**: Proper validation and error responses for edge cases like division by zero
- **In-Memory Storage**: Uses in-memory data store for simplicity (no database required)

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Calculator Operations
- `POST /api/v1/calculate` - Perform arithmetic calculation
- `GET /api/v1/calculations` - Get calculation history (with filtering and pagination)
- `POST /api/v1/calculations` - Save calculation to history
- `GET /api/v1/calculations/{id}` - Get specific calculation
- `DELETE /api/v1/calculations/{id}` - Delete calculation from history

### Settings Management
- `GET /api/v1/settings` - Get calculator settings
- `PUT /api/v1/settings` - Update calculator settings

## Quick Start

### Using Python directly

1. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application:**
   ```bash
   python app.py
   ```

3. **Access the API:**
   - API: http://localhost:8000/api/v1/
   - Interactive docs: http://localhost:8000/docs
   - Health check: http://localhost:8000/api/v1/health

### Using Docker

1. **Build the image:**
   ```bash
   docker build -t calculator-api .
   ```

2. **Run the container:**
   ```bash
   docker run -p 8000:8000 calculator-api
   ```

## Configuration

The application supports configuration via environment variables:

- `APP_BASE_PATH`: Base path for the application (default: empty)
- `HOST`: Server host (default: 0.0.0.0)
- `PORT`: Server port (default: 8000)

Create a `.env` file based on `.env.example` to customize these settings.

## API Usage Examples

### Perform a calculation
```bash
curl -X POST "http://localhost:8000/api/v1/calculate" \
  -H "Content-Type: application/json" \
  -d '{"operand1": 10, "operator": "+", "operand2": 5}'
```

### Get calculation history
```bash
curl "http://localhost:8000/api/v1/calculations?page=1&page_size=10&sort_by=created_at&order=desc"
```

### Update settings
```bash
curl -X PUT "http://localhost:8000/api/v1/settings" \
  -H "Content-Type: application/json" \
  -d '{"decimal_places": 3, "thousands_separator": false}'
```

## Development

The application uses:
- **FastAPI** for the web framework
- **Pydantic** for data validation
- **In-memory storage** for simplicity
- **Uvicorn** as the ASGI server

### Project Structure
```
src/
├── __init__.py
├── main.py              # FastAPI application and startup
├── database.py          # In-memory store management
├── models.py            # Data model definitions
├── schemas.py           # Pydantic request/response models
├── routes/
│   └── api.py          # API route handlers
└── services/
    └── core.py         # Business logic and CRUD operations
```

## Features in Detail

### Number Formatting
- Configurable decimal places (0-10)
- Optional thousands separators (1,234.56)
- Handles very large numbers within specified ranges
- Error formatting for invalid operations

### Calculation History
- Stores all calculations with timestamps
- Filter by operator type
- Sort by creation date or result value
- Paginated results with metadata

### Settings Management
- Decimal places: Number of decimal places to display (0-10)
- Max display length: Maximum length for displayed numbers (8-32)
- Result timeout: Timeout for calculation display in milliseconds (1000-10000)
- Thousands separator: Enable/disable comma separators

### Error Handling
- Division by zero detection
- Range validation for operands and results
- Proper HTTP status codes
- Detailed error messages