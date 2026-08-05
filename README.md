# Currency Converter API

REST API for currency conversion with configurable exchange rate providers.

## Features

- Currency conversion between 10 major currencies (USD, EUR, GBP, JPY, CHF, CAD, AUD, NZD, CNY, INR)
- Configurable rate providers (static, periodic, live)
- Conversion history tracking
- Health monitoring for rate providers
- Exchange rate retrieval with different base currencies

## Quick Start

### Using Python

1. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the application:**
   ```bash
   python app.py
   ```

3. **Access the API:**
   - API Base URL: http://localhost:8000/api/v1
   - Interactive docs: http://localhost:8000/docs
   - Health check: http://localhost:8000/api/v1/health

### Using Docker

1. **Build the image:**
   ```bash
   docker build -t currency-converter-api .
   ```

2. **Run the container:**
   ```bash
   docker run -p 8000:8000 currency-converter-api
   ```

## API Endpoints

### Core Operations

- `POST /api/v1/convert` - Convert currency amount
- `GET /api/v1/rates` - Get current exchange rates
- `GET /api/v1/health` - Health check

### Rate Providers

- `GET /api/v1/rates/providers` - List rate providers
- `GET /api/v1/rates/providers/{id}` - Get provider details
- `PUT /api/v1/rates/providers/{id}` - Update provider config

### Conversion History

- `GET /api/v1/conversions` - Get conversion history (with pagination and filters)
- `POST /api/v1/conversions` - Record a conversion

## Supported Currencies

- USD (US Dollar)
- EUR (Euro)
- GBP (British Pound)
- JPY (Japanese Yen)
- CHF (Swiss Franc)
- CAD (Canadian Dollar)
- AUD (Australian Dollar)
- NZD (New Zealand Dollar)
- CNY (Chinese Yuan)
- INR (Indian Rupee)

## Rate Providers

The API supports three types of rate providers:

1. **Static** - Fixed exchange rates
2. **Periodic** - Rates updated at regular intervals
3. **Live** - Real-time rate updates

## Example Usage

### Convert Currency

```bash
curl -X POST "http://localhost:8000/api/v1/convert" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 100,
    "from_currency": "USD",
    "to_currency": "EUR"
  }'
```

### Get Exchange Rates

```bash
curl "http://localhost:8000/api/v1/rates?base_currency=USD"
```

### Get Conversion History

```bash
curl "http://localhost:8000/api/v1/conversions?page=1&page_size=20"
```

## Data Storage

This implementation uses in-memory storage for demonstration purposes. All data is lost when the application restarts. For production use, replace the in-memory store with a persistent database.

## Environment Variables

- `APP_BASE_PATH` - Optional base path for the API (default: "")

## Development

The application automatically seeds sample data on startup including:
- 3 rate providers with different configurations
- Sample conversion records

All API endpoints include proper error handling and validation using Pydantic models.