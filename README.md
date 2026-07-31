# Calculator API

API for arithmetic calculator with calculation history and memory storage.

## Features

- Perform arithmetic calculations (add, subtract, multiply, divide)
- Store calculation history with filtering and pagination
- Memory slots for storing and recalling numeric values
- Scientific notation for very large/small numbers
- Division by zero error handling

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
docker build -t calculator-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 calculator-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Calculations
- `GET /api/v1/calculations` - List calculation history (with filtering and pagination)
- `POST /api/v1/calculations` - Create a new calculation
- `GET /api/v1/calculations/{id}` - Get a specific calculation
- `DELETE /api/v1/calculations/{id}` - Delete a calculation
- `DELETE /api/v1/calculations` - Clear all calculation history

### Memory
- `GET /api/v1/memories` - List all memory slots
- `POST /api/v1/memories` - Store a value in memory
- `GET /api/v1/memories/{id}` - Get a specific memory value
- `PUT /api/v1/memories/{id}` - Update a memory value
- `DELETE /api/v1/memories/{id}` - Delete a memory value
- `DELETE /api/v1/memories` - Clear all memory slots

## Example Usage

### Create a Calculation
```bash
curl -X POST http://localhost:8000/api/v1/calculations \
  -H "Content-Type: application/json" \
  -d '{"expression": "10 + 5", "operand1": 10, "operation": "add", "operand2": 5}'
```

### Store a Value in Memory
```bash
curl -X POST http://localhost:8000/api/v1/memories \
  -H "Content-Type: application/json" \
  -d '{"name": "Result", "value": 42.5}'
```

### List Calculations with Filtering
```bash
curl "http://localhost:8000/api/v1/calculations?operation=add&sort_by=created_at&order=desc&page=1&page_size=10"
```

## API Documentation

Once the server is running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`