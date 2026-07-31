# Currency Converter API

API for currency conversion with exchange rate management and conversion history tracking.

## Features

- List and retrieve supported currencies (USD, EUR, GBP, JPY, INR)
- Get current exchange rates with configurable base currency
- Perform and store currency conversions
- Calculate conversions without saving to history
- Manage favorite currency pairs

## Getting Started

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Clone the repository
2. Create a virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

### Running the Application

```bash
python app.py
```

Or with uvicorn directly:

```bash
uvicorn src.main:app --host 0.0.0.0 --port 8000 --reload
```

The API will be available at `http://localhost:8000`

### Docker

Build and run with Docker:

```bash
docker build -t currency-converter-api .
docker run -p 8000:8000 currency-converter-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Currencies
- `GET /api/v1/currencies` - List all supported currencies
- `GET /api/v1/currencies/{code}` - Get currency by code

### Exchange Rates
- `GET /api/v1/exchange-rates` - List all exchange rates (optional: `?base_currency=USD`)
- `GET /api/v1/exchange-rates/{source}/{target}` - Get specific exchange rate

### Conversions
- `GET /api/v1/conversions` - List conversion history (with filtering and pagination)
- `POST /api/v1/conversions` - Create a new conversion
- `GET /api/v1/conversions/{id}` - Get conversion by ID
- `DELETE /api/v1/conversions/{id}` - Delete conversion
- `POST /api/v1/conversions/calculate` - Calculate conversion without saving

### Favorites
- `GET /api/v1/favorites` - List favorite currency pairs
- `POST /api/v1/favorites` - Add favorite currency pair
- `GET /api/v1/favorites/{id}` - Get favorite by ID
- `DELETE /api/v1/favorites/{id}` - Remove favorite

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Exchange Rates

The API uses fallback exchange rates:
- USD: 1.00 (base)
- EUR: 0.92
- GBP: 0.79
- JPY: 149.50
- INR: 83.25

Cross-rates are calculated via USD when converting between non-USD currencies.

## License

MIT