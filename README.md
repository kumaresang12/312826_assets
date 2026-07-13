# Currency Converter API

REST API for currency conversion with history, favorites, and rate caching.

## Features

- **Currency Management**: Get available currencies with search functionality
- **Exchange Rates**: Fetch latest and historical exchange rates
- **Conversion History**: Create and track currency conversions with pagination
- **Favorites**: Manage favorite currency pairs with nicknames
- **In-Memory Storage**: Uses in-memory dict storage for fast development
- **OpenAPI Compliant**: Full OpenAPI 3.0.3 specification compliance

## Quick Start

### Using Docker (Recommended)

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

- **Interactive API Docs**: http://localhost:8000/docs
- **OpenAPI JSON**: http://localhost:8000/openapi.json
- **Health Check**: http://localhost:8000/api/health

## API Endpoints

### Health & System
- `GET /api/health` - Health check endpoint

### Currencies
- `GET /api/v1/currencies` - Get available currencies (with optional search)

### Exchange Rates
- `GET /api/v1/rates/latest` - Get latest exchange rates
- `GET /api/v1/rates/historical` - Get historical exchange rates

### Conversions
- `POST /api/v1/conversions` - Create a new conversion
- `GET /api/v1/conversions` - Get conversion history (paginated)
- `GET /api/v1/conversions/{id}` - Get specific conversion
- `DELETE /api/v1/conversions/{id}` - Delete conversion from history

### Favorites
- `POST /api/v1/favorites` - Add currency pair to favorites
- `GET /api/v1/favorites` - Get favorite currency pairs
- `GET /api/v1/favorites/{id}` - Get specific favorite
- `PUT /api/v1/favorites/{id}` - Update favorite (nickname only)
- `DELETE /api/v1/favorites/{id}` - Remove favorite

## Example Usage

### Create a Conversion
```bash
curl -X POST "http://localhost:8000/api/v1/conversions" \
  -H "Content-Type: application/json" \
  -d '{
    "from_currency": "USD",
    "to_currency": "EUR", 
    "amount": 100.0
  }'
```

### Get Latest Exchange Rates
```bash
curl "http://localhost:8000/api/v1/rates/latest?base=USD&symbols=EUR,GBP"
```

### Add to Favorites
```bash
curl -X POST "http://localhost:8000/api/v1/favorites" \
  -H "Content-Type: application/json" \
  -d '{
    "from_currency": "USD",
    "to_currency": "EUR",
    "nickname": "Dollar to Euro"
  }'
```

## Supported Currencies

The API includes support for major world currencies including:
- USD (US Dollar)
- EUR (Euro)
- GBP (British Pound)
- JPY (Japanese Yen)
- CAD (Canadian Dollar)
- AUD (Australian Dollar)
- CHF (Swiss Franc)
- CNY (Chinese Yuan)
- SEK (Swedish Krona)
- NZD (New Zealand Dollar)

## Business Rules

- **Maximum Favorites**: 20 favorite currency pairs per session
- **Same Currency Validation**: From and to currencies must be different
- **Conversion History**: Automatically tracked with timestamps
- **Exchange Rates**: Mock data provided for development (in production, integrate with external API)
- **Pagination**: Conversion history supports pagination (max 50 per page)

## Technical Details

- **Framework**: FastAPI with Python 3.11+
- **Storage**: In-memory dict storage (resets on restart)
- **Validation**: Pydantic v2 for request/response validation
- **CORS**: Enabled for all origins (development configuration)
- **Static Files**: Supports serving React SPA from `/static` directory

## Development

The application uses in-memory storage that persists for the lifetime of the process. Data is automatically seeded on startup with sample currencies, conversions, and favorites.

For production deployment, consider integrating with:
- External exchange rate APIs (e.g., Open Exchange Rates, Fixer.io)
- Persistent database storage (PostgreSQL, MongoDB)
- Redis caching for rate limiting and caching
- Authentication and user management