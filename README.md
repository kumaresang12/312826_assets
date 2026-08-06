# Currency Converter API

Backend API for currency conversion application with exchange rates management, conversion history, and favorite currency pairs.

## Features

- **Currency Management**: Get list of supported currencies with codes, names, and symbols
- **Exchange Rates**: Get current exchange rates for any base currency
- **Currency Conversion**: Convert amounts between currencies with automatic rate lookup
- **Conversion History**: Track and manage past conversions with filtering and pagination
- **Favorite Pairs**: Save and manage favorite currency pairs for quick access

## Quick Start

### Using Python

1. Create a virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

3. Run the application:
   ```bash
   python app.py
   ```

4. Access the API at `http://localhost:8000/api/v1`

### Using Docker

1. Build the image:
   ```bash
   docker build -t currency-converter-api .
   ```

2. Run the container:
   ```bash
   docker run -p 8000:8000 currency-converter-api
   ```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Currencies
- `GET /api/v1/currencies` - Get all supported currencies

### Exchange Rates
- `GET /api/v1/exchange-rates?base_currency=USD` - Get exchange rates for a base currency

### Conversions
- `POST /api/v1/convert` - Convert currency amount
- `GET /api/v1/conversions` - Get conversion history (with filters and pagination)
- `GET /api/v1/conversions/{id}` - Get single conversion
- `DELETE /api/v1/conversions/{id}` - Delete conversion from history

### Favorite Pairs
- `GET /api/v1/favorite-pairs` - Get all favorite pairs
- `POST /api/v1/favorite-pairs` - Create new favorite pair
- `GET /api/v1/favorite-pairs/{id}` - Get single favorite pair
- `PUT /api/v1/favorite-pairs/{id}` - Update favorite pair
- `DELETE /api/v1/favorite-pairs/{id}` - Delete favorite pair

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Example Usage

### Convert Currency
```bash
curl -X POST http://localhost:8000/api/v1/convert \
  -H "Content-Type: application/json" \
  -d '{"source_currency": "USD", "target_currency": "EUR", "amount": 100}'
```

### Get Exchange Rates
```bash
curl http://localhost:8000/api/v1/exchange-rates?base_currency=USD
```

### Create Favorite Pair
```bash
curl -X POST http://localhost:8000/api/v1/favorite-pairs \
  -H "Content-Type: application/json" \
  -d '{"source_currency": "USD", "target_currency": "EUR", "label": "US to Europe"}'
```

## Supported Currencies

The API supports 15 major world currencies:
- USD, EUR, GBP, JPY, CAD, AUD, CHF, CNY, INR, MXN, BRL, KRW, SGD, HKD, NZD

## Notes

- This application uses an in-memory store - data is not persisted between restarts
- Exchange rates are simulated static values for demonstration purposes
- Rate precision: 6 decimal places for rates, 4 decimal places for converted amounts