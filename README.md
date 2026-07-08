# LocalBites API

Restaurant marketplace with hyperlocal delivery and loyalty system.

## Features

- **Restaurant Management**: CRUD operations for restaurants with search and filtering
- **Offer Management**: Time-based promotional offers with usage tracking
- **Order Processing**: Complete order lifecycle with status tracking
- **Loyalty System**: Points-based rewards program with tier management
- **Hyperlocal Delivery**: Neighborhood-based restaurant discovery

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t localbites-api .
docker run -p 8000:8000 localbites-api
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
- **ReDoc**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/api/v1/health

## API Endpoints

### Restaurants
- `GET /api/v1/restaurants` - List restaurants with search and filters
- `POST /api/v1/restaurants` - Create new restaurant
- `GET /api/v1/restaurants/{id}` - Get restaurant details
- `PUT /api/v1/restaurants/{id}` - Update restaurant
- `DELETE /api/v1/restaurants/{id}` - Delete restaurant

### Offers  
- `GET /api/v1/offers` - List offers with filters
- `POST /api/v1/offers` - Create new offer
- `GET /api/v1/offers/{id}` - Get offer details
- `PUT /api/v1/offers/{id}` - Update offer
- `DELETE /api/v1/offers/{id}` - Delete offer

### Orders
- `GET /api/v1/orders` - List orders with filters
- `POST /api/v1/orders` - Create new order
- `GET /api/v1/orders/{id}` - Get order details
- `PUT /api/v1/orders/{id}` - Update order status

### Loyalty
- `GET /api/v1/loyalty/points` - Get loyalty points and transactions
- `POST /api/v1/loyalty/redeem` - Redeem loyalty points

## Sample Data

The application includes sample data:
- 4 restaurants across different cuisines and neighborhoods
- 3 active promotional offers
- 3 sample orders with different statuses

## Configuration

Environment variables can be set in a `.env` file:

```env
APP_BASE_PATH=""  # Base path for API routes (optional)
DEBUG=false       # Enable debug mode
```

## Architecture

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: No external database dependencies
- **Uvicorn**: ASGI server for production deployment

## Business Logic

- **Restaurant Email Uniqueness**: Enforced across active restaurants
- **Offer Activation**: Automatically computed based on date ranges
- **Order Calculations**: Automatic subtotal, tax, delivery fee, and discount calculations
- **Loyalty Points**: Earned at 1 point per $10 spent, redeemable at $0.01 per point
- **Tier System**: Bronze/Silver/Gold/Platinum based on total points earned

## Development

The application uses an in-memory data store that persists for the lifetime of the process. All data is reset when the application restarts.

For production use, replace the in-memory store with a proper database like PostgreSQL.