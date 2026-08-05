# Scientific Calculator API

A FastAPI-based REST API for a cross-platform scientific calculator with history management, constants library, and user settings.

## Features

- **Calculation History**: Store and retrieve mathematical expressions and results
- **Constants Library**: Built-in mathematical and physical constants with custom constant support
- **User Settings**: Configurable themes, angle modes, decimal precision, and more
- **Advanced Search**: Filter calculations by date range and search terms
- **Batch Operations**: Delete multiple calculations at once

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
   - API: http://localhost:8000/api/v1
   - Health check: http://localhost:8000/api/v1/health
   - Interactive docs: http://localhost:8000/docs

### Docker Deployment

1. **Build the image**:
   ```bash
   docker build -t scientific-calculator-api .
   ```

2. **Run the container**:
   ```bash
   docker run -p 8000:8000 scientific-calculator-api
   ```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Calculations
- `GET /api/v1/calculations` - List calculation history with filters
- `POST /api/v1/calculations` - Create new calculation
- `GET /api/v1/calculations/{id}` - Get specific calculation
- `DELETE /api/v1/calculations/{id}` - Delete calculation
- `POST /api/v1/calculations/batch-delete` - Delete multiple calculations

### Constants
- `GET /api/v1/constants` - List all constants
- `POST /api/v1/constants` - Create custom constant
- `PUT /api/v1/constants/{id}` - Update custom constant
- `DELETE /api/v1/constants/{id}` - Delete custom constant

### Settings
- `GET /api/v1/settings` - Get user settings
- `PUT /api/v1/settings` - Update user settings

## Data Models

### Calculation Types
- `basic` - Basic arithmetic operations
- `trigonometric` - Sin, cos, tan functions
- `logarithmic` - Log and natural log
- `exponential` - Power and exponential functions
- `factorial` - Factorial operations
- `combination` - Combinatorial functions
- `permutation` - Permutation functions

### Built-in Constants
- **π (Pi)**: 3.14159... - Ratio of circle circumference to diameter
- **e (Euler's number)**: 2.71828... - Base of natural logarithm
- **φ (Golden ratio)**: 1.61803... - Golden ratio constant
- **c (Speed of light)**: 299,792,458 m/s - Speed of light in vacuum
- **h (Planck constant)**: 6.626×10⁻³⁴ J⋅Hz⁻¹ - Planck constant

### Settings Options
- **Theme**: light, dark, system
- **Angle Mode**: degrees, radians
- **Decimal Places**: 0-15 precision
- **Scientific Notation**: Enable/disable
- **Haptic Feedback**: Enable/disable
- **Sound**: Enable/disable
- **History Limit**: 10-500 calculations

## Configuration

Create a `.env` file for environment variables:

```env
APP_BASE_PATH=
```

- `APP_BASE_PATH`: Base path for API deployment (e.g., `/calculator` for subpath deployment)

## Architecture

- **FastAPI**: Modern Python web framework
- **In-Memory Storage**: Dict-based storage for development/demo
- **Pydantic**: Data validation and serialization
- **CORS**: Cross-origin resource sharing enabled
- **Static Files**: Serves frontend assets when available

## Development

The application uses an in-memory store for simplicity. Data is reset on restart. For production use, integrate with a persistent database.

### Project Structure
```
src/
├── __init__.py
├── main.py              # FastAPI app with static file serving
├── database.py          # In-memory store management
├── models.py            # Entity collection definitions
├── schemas.py           # Pydantic request/response models
├── routes/
│   ├── __init__.py
│   └── api.py          # API route handlers
└── services/
    ├── __init__.py
    └── core.py         # Business logic and CRUD operations
```

## License

This project is provided as-is for demonstration purposes.