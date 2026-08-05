# Currency Converter API

A FastAPI-based currency conversion service with real-time exchange rates and conversion history tracking.

## Features

- **Currency Management**: Support for 9 major currencies (USD, EUR, GBP, JPY, CAD, AUD, CHF, CNY, INR)
- **Currency Conversion**: Convert amounts between supported currencies with real-time exchange rates
- **Conversion History**: Track and retrieve conversion history with filtering and pagination
- **Exchange Rates**: Get current exchange rates for currency pairs
- **Search**: Search currencies by code or name

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Currencies
- `GET /api/v1/currencies` - Get list of supported currencies
  - Query params: `search` (filter by code or name)

### Conversions
- `POST /api/v1/convert` - Convert currency amount
- `GET /api/v1/conversions` - Get conversion history (paginated)
  - Query params: `from_currency`, `to_currency`, `page`, `page_size`
- `GET /api/v1/conversions/{id}` - Get specific conversion
- `DELETE /api/v1/conversions/{id}` - Delete conversion from history

### Exchange Rates
- `GET /api/v1/exchange-rates` - Get current exchange rates
  - Query params: `base_currency`, `target_currencies`

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t currency-converter .
docker run -p 8000:8000 currency-converter
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- Interactive docs: `http://localhost:8000/docs`
- OpenAPI schema: `http://localhost:8000/openapi.json`

## Example Usage

### Convert Currency
```bash
curl -X POST "http://localhost:8000/api/v1/convert" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 100.0,
    "from_currency": "USD",
    "to_currency": "EUR"
  }'
```

### Get Currencies
```bash
curl "http://localhost:8000/api/v1/currencies?search=dollar"
```

### Get Exchange Rates
```bash
curl "http://localhost:8000/api/v1/exchange-rates?base_currency=USD&target_currencies=EUR&target_currencies=GBP"
```

## Configuration

The application supports the following environment variables:

- `APP_BASE_PATH`: Base path for deployment behind reverse proxy (optional)

## Data Storage

This implementation uses in-memory storage for simplicity. In production, you would typically use a database like PostgreSQL or MongoDB for persistent storage.

## Exchange Rate Data

The current implementation uses mock exchange rates. In production, you would integrate with a real exchange rate API such as:
- ExchangeRate-API
- Fixer.io
- CurrencyAPI
- Open Exchange Rates