# Multi-Mode Calculator API

A multi-mode calculator API supporting Basic, Scientific, and Financial calculations with history tracking.

## Features

- **Basic Mode**: Arithmetic operations (+, -, *, /, %) with expression parsing (PEMDAS)
- **Scientific Mode**: Trigonometric functions, logarithms, exponentials, powers, roots, factorial
- **Financial Mode**: Loan/mortgage payments, compound interest, ROI calculations
- **Memory Functions**: M+, M-, MR, MC operations
- **Settings**: Configurable angle mode (deg/rad), decimal places, theme, thousand separator
- **History**: Full calculation history with filtering, sorting, and pagination

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t calculator-api .

# Run the container
docker run -p 8000:8000 calculator-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Calculations
- `GET /api/v1/calculations` - List calculation history (with filtering, sorting, pagination)
- `POST /api/v1/calculations` - Create a calculation record
- `DELETE /api/v1/calculations` - Clear all calculation history
- `GET /api/v1/calculations/{id}` - Get a specific calculation
- `DELETE /api/v1/calculations/{id}` - Delete a calculation

### Basic Calculations
- `POST /api/v1/calculations/basic` - Perform basic arithmetic

### Scientific Calculations
- `POST /api/v1/calculations/scientific` - Perform scientific calculation

### Financial Calculations
- `POST /api/v1/calculations/financial/loan` - Calculate loan payment
- `POST /api/v1/calculations/financial/compound-interest` - Calculate compound interest
- `POST /api/v1/calculations/financial/roi` - Calculate ROI

### Memory
- `GET /api/v1/memory` - Get current memory value
- `POST /api/v1/memory` - Update memory (add, subtract, set, clear)
- `DELETE /api/v1/memory` - Clear memory

### Settings
- `GET /api/v1/settings` - Get calculator settings
- `PUT /api/v1/settings` - Update settings

## Example Usage

### Basic Calculation
```bash
curl -X POST http://localhost:8000/api/v1/calculations/basic \
  -H "Content-Type: application/json" \
  -d '{"expression": "5 + 3 * 2"}'
```

### Scientific Calculation
```bash
curl -X POST http://localhost:8000/api/v1/calculations/scientific \
  -H "Content-Type: application/json" \
  -d '{"function_name": "sin", "operand": 30, "angle_mode": "deg"}'
```

### Loan Calculation
```bash
curl -X POST http://localhost:8000/api/v1/calculations/financial/loan \
  -H "Content-Type: application/json" \
  -d '{"principal": 250000, "annual_rate": 6.5, "term_years": 30}'
```

### Memory Operations
```bash
# Add to memory
curl -X POST http://localhost:8000/api/v1/memory \
  -H "Content-Type: application/json" \
  -d '{"operation": "add", "value": 100}'

# Get memory
curl http://localhost:8000/api/v1/memory
```

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses in-memory storage. Data persists for the lifetime of the process but is reset on restart.