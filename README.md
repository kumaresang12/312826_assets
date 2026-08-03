# Calculator API

Backend API for a calculator web application with calculation history tracking.

## Features

- Perform arithmetic operations (add, subtract, multiply, divide)
- Track calculation history with filtering and pagination
- Memory storage for calculator values
- Statistics on calculations performed

## Quick Start

### Local Development

1. Create a virtual environment:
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

The API will be available at `http://localhost:8000`.

### Docker

Build and run with Docker:

```bash
docker build -t calculator-api .
docker run -p 8000:8000 calculator-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Calculations
- `POST /api/v1/calculations` - Perform a calculation
- `GET /api/v1/calculations` - List calculation history (with filtering/pagination)
- `GET /api/v1/calculations/{id}` - Get a specific calculation
- `DELETE /api/v1/calculations/{id}` - Delete a calculation
- `DELETE /api/v1/calculations` - Clear all calculations
- `GET /api/v1/calculations/statistics` - Get calculation statistics

### Memory
- `GET /api/v1/memory` - Get current memory value
- `PUT /api/v1/memory` - Update memory value
- `DELETE /api/v1/memory` - Clear memory (reset to zero)

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Example Usage

### Perform a calculation:
```bash
curl -X POST http://localhost:8000/api/v1/calculations \
  -H "Content-Type: application/json" \
  -d '{"operand1": 10, "operand2": 5, "operation": "add"}'
```

### List calculations:
```bash
curl http://localhost:8000/api/v1/calculations?operation=add&page=1&page_size=10
```

### Store value in memory:
```bash
curl -X PUT http://localhost:8000/api/v1/memory \
  -H "Content-Type: application/json" \
  -d '{"value": 42.5}'