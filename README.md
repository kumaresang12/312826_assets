# Calculator API

A FastAPI-based calculator application with history tracking and user sessions.

## Features

- **Calculator Operations**: Support for addition, subtraction, multiplication, and division
- **Session Management**: Create and manage calculation sessions
- **History Tracking**: Store and retrieve calculation history per session
- **Input Validation**: Automatic validation of calculation results and division by zero prevention
- **Pagination**: Paginated listing of calculation history
- **Health Check**: Built-in health check endpoint

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Sessions
- `POST /api/v1/sessions` - Create a new calculator session
- `GET /api/v1/sessions/{id}` - Get session details with calculation count
- `PUT /api/v1/sessions/{id}` - Update session name/description
- `DELETE /api/v1/sessions/{id}` - Delete session and all its calculations

### Calculations
- `GET /api/v1/calculations` - Get calculation history (with optional session filter and pagination)
- `POST /api/v1/calculations` - Save a calculation result
- `DELETE /api/v1/calculations/{id}` - Delete a specific calculation

## Quick Start

### Using Docker

```bash
# Build the image
docker build -t calculator-api .

# Run the container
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

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

## Usage Examples

### Create a Session
```bash
curl -X POST "http://localhost:8000/api/v1/sessions" \
  -H "Content-Type: application/json" \
  -d '{"name": "My Math Session", "description": "Basic calculations"}'
```

### Save a Calculation
```bash
curl -X POST "http://localhost:8000/api/v1/calculations" \
  -H "Content-Type: application/json" \
  -d '{
    "session_id": "session-uuid-here",
    "expression": "5 + 3 = 8",
    "result": 8,
    "operation_type": "addition",
    "operand1": 5,
    "operand2": 3
  }'
```

### Get Calculation History
```bash
curl "http://localhost:8000/api/v1/calculations?session_id=session-uuid-here&page=1&page_size=10"
```

## Data Storage

This application uses in-memory storage for simplicity. All data is lost when the application restarts. For production use, consider integrating with a persistent database.

## Configuration

The application supports configuration via environment variables:
- `APP_BASE_PATH`: Optional base path for the API (default: empty)

Copy `.env.example` to `.env` and modify as needed.

## Business Rules

- **Result Verification**: The server validates that the provided result matches the calculation
- **Division by Zero**: Prevented with proper error handling
- **Session Relationships**: Calculations must belong to an existing session
- **Cascade Deletion**: Deleting a session removes all its calculations
- **Expression Format**: Should follow the pattern "operand1 operator operand2 = result"