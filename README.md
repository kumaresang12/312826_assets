# Calculator History API

API for managing calculator operations and user history with formulas.

## Features

- **Calculations Management**: Store and retrieve calculation history with operations (add, subtract, multiply, divide)
- **Formula Library**: Save and manage reusable mathematical formulas with variables
- **Statistics**: Get calculation statistics including operation breakdowns and activity metrics
- **Search & Filter**: Filter calculations by operation type, search formulas by name/description
- **Pagination**: Paginated results for all list endpoints

## Quick Start

### Local Development

1. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the server**:
   ```bash
   python app.py
   ```

3. **Access the API**:
   - API Documentation: http://localhost:8000/docs
   - Health Check: http://localhost:8000/api/v1/health

### Docker

1. **Build and run**:
   ```bash
   docker build -t calculator-history-api .
   docker run -p 8000:8000 calculator-history-api
   ```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Calculations
- `GET /api/v1/calculations` - List calculations with filtering and pagination
- `POST /api/v1/calculations` - Create new calculation
- `GET /api/v1/calculations/{id}` - Get specific calculation
- `DELETE /api/v1/calculations/{id}` - Delete calculation
- `GET /api/v1/calculations/stats` - Get calculation statistics

### Formulas
- `GET /api/v1/formulas` - List formulas with search and pagination
- `POST /api/v1/formulas` - Create new formula
- `GET /api/v1/formulas/{id}` - Get specific formula
- `PUT /api/v1/formulas/{id}` - Update formula
- `DELETE /api/v1/formulas/{id}` - Delete formula

## Data Storage

This application uses in-memory storage for simplicity. All data is lost when the application restarts. For production use, consider integrating with a persistent database.

## Configuration

Use environment variables for configuration:
- `APP_BASE_PATH`: Base path for API routing (default: empty)
- Copy `.env.example` to `.env` and modify as needed

## Development

The application follows FastAPI best practices:
- Pydantic models for request/response validation
- Dependency injection for data access
- Comprehensive error handling
- OpenAPI/Swagger documentation

### Sample Data

The application automatically seeds sample data on startup:
- 5 example calculations covering all operation types
- 4 mathematical formulas (quadratic, circle area, Pythagorean theorem, compound interest)

### Architecture

```
src/
├── main.py          # FastAPI application setup
├── database.py      # In-memory storage management
├── models.py        # Data model definitions
├── schemas.py       # Pydantic request/response models
├── routes/
│   └── api.py       # API route handlers
└── services/
    └── core.py      # Business logic and data operations