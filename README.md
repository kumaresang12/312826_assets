# Currency Converter API

Production-ready currency conversion application with exchange rates and history tracking.

## Features

- **Real-time Currency Conversion**: Convert between 15+ supported currencies
- **Conversion History**: Track and filter past conversions with pagination
- **Favorite Currency Pairs**: Save frequently used currency pairs
- **Exchange Rate API**: Get current rates for any base currency
- **RESTful API**: Complete OpenAPI 3.0 specification

## Supported Currencies

USD, EUR, GBP, JPY, CAD, AUD, CHF, CNY, INR, BRL, KRW, MXN, SGD, NZD, ZAR

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t currency-converter-api .
docker run -p 8000:8000 currency-converter-api
```

### Using Python

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Currency Conversion
- `POST /api/v1/convert` - Convert amount between currencies
- `GET /api/v1/conversions` - Get conversion history (with filtering)
- `DELETE /api/v1/conversions/{id}` - Delete conversion record

### Exchange Rates
- `GET /api/v1/rates` - Get exchange rates for base currency

### Currency Management
- `GET /api/v1/currencies` - List supported currencies

### Favorites
- `GET /api/v1/favorites` - Get favorite currency pairs
- `POST /api/v1/favorites` - Add favorite currency pair
- `DELETE /api/v1/favorites/{id}` - Remove favorite pair

## API Documentation

Visit `http://localhost:8000/docs` for interactive API documentation (Swagger UI).

## Example Usage

### Convert Currency
```bash
curl -X POST "http://localhost:8000/api/v1/convert" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 100.00,
    "from_currency": "USD",
    "to_currency": "EUR"
  }'
```

### Get Exchange Rates
```bash
curl "http://localhost:8000/api/v1/rates?base_currency=USD"
```

### Add Favorite Pair
```bash
curl -X POST "http://localhost:8000/api/v1/favorites" \
  -H "Content-Type: application/json" \
  -d '{
    "from_currency": "USD",
    "to_currency": "EUR",
    "label": "Dollar to Euro"
  }'
```

## Architecture

- **FastAPI**: Modern Python web framework with automatic API documentation
- **Pydantic**: Data validation and serialization
- **In-memory Storage**: Fast, lightweight data storage for development
- **Production Ready**: Includes Docker configuration and proper error handling

## Development

The application uses in-memory storage with pre-seeded sample data. In production, replace with a proper database like PostgreSQL.

### Project Structure
```
src/
├── main.py          # FastAPI application and startup
├── schemas.py       # Pydantic models for validation
├── routes/
│   └── api.py       # API route handlers
├── services/
│   └── core.py      # Business logic and data operations
├── database.py      # In-memory store configuration
└── models.py        # Data model definitions
```

## Configuration

Environment variables can be configured in `.env` file:
- `APP_BASE_PATH`: Base path for API routes (default: empty)

## License

MIT License - see LICENSE file for details.