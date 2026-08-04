# Calculator API

REST API for calculator operations with user authentication and persistent storage.

## Features

- User registration and authentication with JWT tokens
- Calculator operations (+, -, *, /)
- Memory functions (M+, M-, MC)
- Calculation history with filtering and pagination
- CSV export of calculation history
- User profile management

## Quick Start

### Using Docker

```bash
# Build and run with Docker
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

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI spec: `http://localhost:8000/openapi.json`

## Authentication

The API uses JWT tokens for authentication. Most calculator endpoints require authentication.

### Demo User

A demo user is pre-seeded for testing:
- Username: `demo_user`
- Email: `demo@example.com`
- Password: `password123`

### Registration

```bash
curl -X POST "http://localhost:8000/api/v1/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123"
  }'
```

### Login

```bash
curl -X POST "http://localhost:8000/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "demo_user",
    "password": "password123"
  }'
```

## Calculator Operations

### Basic Calculation

```bash
curl -X POST "http://localhost:8000/api/v1/calculator/calculate" \
  -H "Content-Type: application/json" \
  -d '{
    "operand1": 10,
    "operator": "+",
    "operand2": 5
  }'
```

### Memory Operations

```bash
# Add to memory (M+)
curl -X POST "http://localhost:8000/api/v1/calculator/memory/add" \
  -H "Content-Type: application/json" \
  -d '{"value": 42.5}'

# Get memory value
curl -X GET "http://localhost:8000/api/v1/calculator/memory"

# Clear memory (MC)
curl -X POST "http://localhost:8000/api/v1/calculator/memory/clear"
```

### Calculation History

```bash
# Get history with pagination
curl -X GET "http://localhost:8000/api/v1/calculator/history?page=1&page_size=10"

# Filter by operator
curl -X GET "http://localhost:8000/api/v1/calculator/history?operator=%2B"

# Export as CSV
curl -X GET "http://localhost:8000/api/v1/calculator/history/export" \
  -H "Accept: text/csv"
```

## Architecture

### In-Memory Storage

This application uses an in-memory dictionary for data storage, making it suitable for development and testing. Data is lost when the application restarts.

### Project Structure

```
src/
├── __init__.py          # Package initialization
├── main.py             # FastAPI application and static file serving
├── database.py         # In-memory store management
├── models.py           # Data model definitions
├── schemas.py          # Pydantic request/response schemas
├── routes/
│   ├── __init__.py
│   └── api.py          # API route handlers
└── services/
    ├── __init__.py
    └── core.py         # Business logic and CRUD operations
```

### Key Components

- **Authentication**: JWT-based with access and refresh tokens
- **Password Security**: BCrypt hashing with cost factor 12
- **Decimal Precision**: 10 decimal places for all calculations
- **Error Handling**: Proper HTTP status codes and error messages
- **Validation**: Pydantic schemas for request/response validation

## Environment Variables

Copy `.env.example` to `.env` and customize:

```bash
cp .env.example .env
```

- `APP_BASE_PATH`: Base path for deployment under a subpath
- `JWT_SECRET`: Secret key for JWT token signing (change in production)

## Development

### Running Tests

The application includes sample data and can be tested using the Swagger UI at `/docs`.

### Code Structure

- **Routes** (`src/routes/api.py`): FastAPI route definitions
- **Services** (`src/services/core.py`): Business logic and data operations
- **Schemas** (`src/schemas.py`): Pydantic models for validation
- **Database** (`src/database.py`): In-memory storage management

## Production Considerations

- Change `JWT_SECRET` to a secure random value
- Implement rate limiting for authentication endpoints
- Add proper logging and monitoring
- Replace in-memory storage with persistent database
- Add HTTPS/TLS termination
- Implement proper session management