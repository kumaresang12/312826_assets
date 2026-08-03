# Currency Converter API

A FastAPI application that provides currency conversion functionality with exchange rates, user favorites, and conversion history.

## Features

- **Exchange Rates**: Get current exchange rates for 20+ major currencies
- **Currency Conversion**: Convert amounts between different currencies
- **Favorites**: Save frequently used currency pairs with optional nicknames
- **Conversion History**: Track and manage conversion history with pagination and filtering

## Supported Currencies

USD, EUR, GBP, JPY, CAD, AUD, CHF, CNY, INR, MXN, BRL, SGD, HKD, NZD, SEK, NOK, DKK, ZAR, KRW, AED

## Quick Start

### Using Docker

```bash
# Build and run the container
docker build -t currency-converter-api .
docker run -p 8000:8000 currency-converter-api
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

- **Interactive API Docs**: `http://localhost:8000/docs`
- **ReDoc Documentation**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Endpoints

### Exchange Rates
- `GET /api/v1/exchange-rates` - Get current exchange rates
  - Query params: `base_currency` (default: USD), `target_currencies[]`

### Currency Conversion
- `POST /api/v1/convert` - Convert amount between currencies
  - Body: `{"amount": 100, "from_currency": "USD", "to_currency": "EUR"}`

### Favorites
- `GET /api/v1/favorites` - List all favorite currency pairs
- `POST /api/v1/favorites` - Add a new favorite pair
- `DELETE /api/v1/favorites/{id}` - Remove a favorite pair

### Conversion History
- `GET /api/v1/history` - Get conversion history with optional filters
  - Query params: `from_currency`, `to_currency`, `page`, `page_size`
- `POST /api/v1/history` - Record a conversion in history
- `DELETE /api/v1/history/{id}` - Delete a history entry

## Configuration

Create a `.env` file to customize settings:

```bash
# Optional application base path
APP_BASE_PATH=/currency-converter
```

## Data Storage

This application uses in-memory storage for simplicity. All data is reset when the application restarts. In production, consider integrating with a proper database system.

## Sample Data

The application comes with sample favorites and conversion history entries to demonstrate functionality.

## Development

The application structure follows FastAPI best practices:

- `src/main.py` - FastAPI application setup
- `src/routes/api.py` - API route handlers
- `src/services/core.py` - Business logic and data operations
- `src/schemas.py` - Pydantic models for request/response validation
- `src/database.py` - In-memory data store management

## License

This project is provided as-is for demonstration purposes.