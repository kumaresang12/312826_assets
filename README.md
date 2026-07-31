# Currency Converter API

Backend API for currency conversion mobile application with offline-first architecture.

## Features

- **Currency Management**: List and retrieve supported currencies with filtering and search
- **Exchange Rates**: Get current rates with freshness metadata, refresh rates, and view history
- **Conversions**: Perform currency conversions with rate tracking and history
- **Settings**: Configure default currencies, cache expiry, and display preferences
- **Favorite Pairs**: Save frequently used currency pairs for quick access

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the server:
```bash
python app.py
```

The API will be available at `http://localhost:8000`.

### Docker

Build and run with Docker:

```bash
docker build -t currency-converter-api .
docker run -p 8000:8000 currency-converter-api
```

## API Documentation

Once running, access the interactive API documentation:

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## API Endpoints

### Health Check
- `GET /api/v1/health` - API health status

### Currencies
- `GET /api/v1/currencies` - List all currencies (with optional filters)
- `GET /api/v1/currencies/{currency_id}` - Get currency by ID

### Exchange Rates
- `GET /api/v1/exchange-rates` - Get current rates with freshness metadata
- `POST /api/v1/exchange-rates/refresh` - Force refresh rates
- `GET /api/v1/exchange-rates/history` - Get historical rate snapshots

### Conversions
- `GET /api/v1/conversions` - List conversion history
- `POST /api/v1/conversions` - Perform a conversion
- `GET /api/v1/conversions/{conversion_id}` - Get conversion details
- `DELETE /api/v1/conversions/{conversion_id}` - Delete conversion

### Settings
- `GET /api/v1/settings` - Get current settings
- `PUT /api/v1/settings` - Update settings

### Favorite Pairs
- `GET /api/v1/favorite-pairs` - List favorite currency pairs
- `POST /api/v1/favorite-pairs` - Add a favorite pair
- `DELETE /api/v1/favorite-pairs/{pair_id}` - Remove a favorite pair

## Rate Freshness

Exchange rates include freshness metadata:
- **fresh**: Less than 4 hours old
- **stale**: 4-24 hours old
- **critically_stale**: More than 24 hours old

## Environment Variables

- `APP_BASE_PATH`: Optional base path prefix for all routes (default: empty)

## Data Storage

This API uses in-memory storage for demonstration purposes. Data is seeded with sample currencies, exchange rates, and favorite pairs on startup.

## Supported Currencies

Pre-seeded currencies include:
- USD (US Dollar)
- EUR (Euro)
- GBP (British Pound)
- JPY (Japanese Yen)
- CAD (Canadian Dollar)
- AUD (Australian Dollar)
- CHF (Swiss Franc)
- CNY (Chinese Yuan)
- INR (Indian Rupee)
- MXN (Mexican Peso)
- BRL (Brazilian Real)