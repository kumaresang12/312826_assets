# NextDine API

Food delivery platform API for NextDine - a comprehensive backend service for managing restaurants, orders, delivery partners, and hubs.

## Features

- **Restaurant Management**: Create, update, and manage restaurant profiles with tier-based commission rates
- **Order Processing**: Handle customer orders with automatic pricing calculations and status tracking
- **Delivery Partner Management**: Manage in-house and gig worker delivery partners across multiple hubs
- **Hub Operations**: Coordinate delivery operations across different cities with capacity management

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Restaurants
- `GET /api/v1/restaurants` - List restaurants with filtering and pagination
- `POST /api/v1/restaurants` - Create new restaurant
- `GET /api/v1/restaurants/{id}` - Get restaurant details
- `PUT /api/v1/restaurants/{id}` - Update restaurant
- `DELETE /api/v1/restaurants/{id}` - Delete restaurant

### Orders
- `GET /api/v1/orders` - List orders with filtering and pagination
- `POST /api/v1/orders` - Create new order
- `GET /api/v1/orders/{id}` - Get order details
- `PUT /api/v1/orders/{id}` - Update order status

### Delivery Partners
- `GET /api/v1/delivery-partners` - List delivery partners
- `POST /api/v1/delivery-partners` - Create new delivery partner
- `GET /api/v1/delivery-partners/{id}` - Get delivery partner details
- `PUT /api/v1/delivery-partners/{id}` - Update delivery partner

### Hubs
- `GET /api/v1/hubs` - List hubs
- `POST /api/v1/hubs` - Create new hub
- `GET /api/v1/hubs/{id}` - Get hub details
- `PUT /api/v1/hubs/{id}` - Update hub

## Business Logic

### Restaurant Tiers
- **Tier A**: 18-22% commission rate, premium restaurants
- **Tier B**: 22-26% commission rate, mid-range restaurants  
- **Tier C**: 26-30% commission rate, budget restaurants

### Order Flow
1. **Pending**: Order created, awaiting confirmation
2. **Confirmed**: Restaurant confirmed the order
3. **Preparing**: Food is being prepared
4. **Ready**: Order ready for pickup
5. **Picked Up**: Delivery partner collected the order
6. **Delivered**: Order delivered to customer
7. **Cancelled**: Order cancelled at any stage

### Delivery Zones
- High density zones: ₹12-15 delivery fee
- Medium density zones: ₹20-25 delivery fee

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t nextdine-api .
docker run -p 8000:8000 nextdine-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py

# Or using uvicorn directly
uvicorn src.main:app --host 0.0.0.0 --port 8000 --reload
```

## Configuration

Create a `.env` file in the root directory:

```env
APP_BASE_PATH=
API_TITLE=NextDine API
API_DESCRIPTION=Food delivery platform API for NextDine
API_VERSION=1.0.0
```

## Data Storage

This application uses an in-memory data store for simplicity. Data includes:

- **4 Sample Restaurants** across different tiers and cuisines
- **3 Sample Hubs** in Bangalore, Mumbai, and Delhi NCR
- **4 Sample Delivery Partners** across different hubs
- **3 Sample Orders** with realistic items and pricing

## API Documentation

Once the server is running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Architecture

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **In-memory Storage**: Simple dict-based data persistence
- **Docker**: Containerized deployment
- **CORS Enabled**: Frontend integration ready

## Development

The codebase follows a clean architecture pattern:

```
src/
├── main.py              # FastAPI app configuration
├── database.py          # In-memory store management  
├── models.py           # Data model definitions
├── schemas.py          # Pydantic request/response models
├── routes/
│   └── api.py          # API route handlers
└── services/
    └── core.py         # Business logic and CRUD operations
```

## Production Considerations

For production deployment:

1. Replace in-memory storage with a proper database (PostgreSQL, MongoDB)
2. Add authentication and authorization
3. Implement rate limiting
4. Add comprehensive logging
5. Set up monitoring and health checks
6. Configure environment-specific settings
7. Add data persistence and backup strategies