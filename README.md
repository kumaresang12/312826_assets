# Stock Ticker API

FastAPI backend for NYSE stock ticker search and real-time price data with Yahoo Finance integration.

## Features

- **Stock Search**: Autocomplete search for NYSE and NASDAQ stock tickers
- **Real-time Quotes**: Get current stock prices, market data, and financial indicators  
- **Watchlist Management**: Add/remove stocks from personal watchlist with live quotes
- **Market Status**: Check if markets are open/closed with next open/close times
- **Health Monitoring**: Built-in health check endpoint for monitoring

## Quick Start

### Local Development

1. **Clone and Setup**
```bash
git clone <repository-url>
cd stock-ticker-api
```

2. **Install Dependencies**
```bash
pip install -r requirements.txt
```

3. **Run the Application**
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Docker Deployment

1. **Build Image**
```bash
docker build -t stock-ticker-api .
```

2. **Run Container**
```bash
docker run -p 8000:8000 stock-ticker-api
```

## API Documentation

Once running, visit:
- **Interactive Docs**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **OpenAPI Spec**: http://localhost:8000/openapi.json

## API Endpoints

### Stock Data
- `GET /api/v1/search` - Search stock tickers with autocomplete
- `GET /api/v1/quote/{ticker}` - Get real-time stock quote
- `GET /api/v1/market-status` - Check market open/closed status

### Watchlist Management  
- `GET /api/v1/watchlist` - Get user's watchlist with quotes
- `POST /api/v1/watchlist` - Add ticker to watchlist
- `DELETE /api/v1/watchlist/{ticker}` - Remove ticker from watchlist

### Monitoring
- `GET /api/v1/health` - Health check endpoint

## Usage Examples

### Search Tickers
```bash
curl "http://localhost:8000/api/v1/search?q=AAPL&limit=5"
```

### Get Stock Quote
```bash
curl "http://localhost:8000/api/v1/quote/AAPL"
```

### Add to Watchlist
```bash
curl -X POST "http://localhost:8000/api/v1/watchlist" \
  -H "Content-Type: application/json" \
  -d '{"ticker": "AAPL"}'
```

### Get Watchlist
```bash
curl "http://localhost:8000/api/v1/watchlist"
```

## Configuration

Environment variables can be set via `.env` file:

```bash
cp .env.example .env
# Edit .env with your settings
```

Available configuration:
- `APP_BASE_PATH`: Base path prefix for API routes
- `API_RATE_LIMIT`: Rate limiting configuration  
- `DEBUG`: Enable debug mode

## Architecture

- **FastAPI**: Modern Python web framework with automatic API documentation
- **In-Memory Storage**: Uses Python dictionaries for data persistence during runtime
- **Pydantic**: Data validation and serialization with type hints
- **Mock Data**: Includes realistic sample stock data for development/testing

## Development

The application uses an in-memory data store that persists for the lifetime of the process. Sample watchlist data is automatically seeded on startup.

**Project Structure:**
```
src/
├── main.py              # FastAPI app configuration
├── database.py          # In-memory data store
├── models.py            # Data model definitions  
├── schemas.py           # Pydantic request/response models
├── routes/
│   └── api.py          # API route handlers
└── services/
    └── core.py         # Business logic and mock data
```

## Production Considerations

- Replace mock data with actual Yahoo Finance API integration
- Add Redis for caching and rate limiting
- Implement proper authentication/authorization
- Add comprehensive logging and monitoring
- Use persistent database for watchlist storage
- Configure CORS policies for your domain
- Set up proper CI/CD pipeline

## License

This project is licensed under the MIT License.