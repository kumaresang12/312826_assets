# Premium Food Delivery Platform API

A FastAPI-based backend service for a premium food delivery platform specializing in event catering, vendor management, and delivery tracking.

## Features

- **Order Management**: Create, track, and manage premium catering orders
- **Vendor Management**: Onboard and manage premium restaurants and caterers
- **Delivery Tracking**: Real-time delivery tracking with temperature monitoring
- **Event Catering**: Support for corporate events, weddings, and special occasions
- **Multi-segment Support**: Premium fine dining, event caterers, niche specialists, emerging premium

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run
docker build -t premium-food-delivery-api .
docker run -p 8000:8000 premium-food-delivery-api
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

- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **OpenAPI Schema**: `http://localhost:8000/openapi.json`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Orders
- `GET /api/v1/orders` - List orders with filtering and pagination
- `POST /api/v1/orders` - Create new order
- `GET /api/v1/orders/{id}` - Get order by ID
- `PUT /api/v1/orders/{id}` - Update order
- `PATCH /api/v1/orders/{id}/status` - Update order status

### Vendors
- `GET /api/v1/vendors` - List vendors with filtering and pagination
- `POST /api/v1/vendors` - Create new vendor
- `GET /api/v1/vendors/{id}` - Get vendor by ID
- `PUT /api/v1/vendors/{id}` - Update vendor

### Deliveries
- `GET /api/v1/deliveries` - List deliveries with filtering and pagination
- `POST /api/v1/deliveries` - Create new delivery
- `GET /api/v1/deliveries/{id}` - Get delivery by ID
- `PUT /api/v1/deliveries/{id}` - Update delivery
- `PATCH /api/v1/deliveries/{id}/status` - Update delivery status with location tracking

## Data Models

### Order Statuses
- `pending` - Order received, awaiting confirmation
- `confirmed` - Order confirmed by vendor
- `preparing` - Food preparation in progress
- `ready` - Order ready for pickup
- `in_transit` - Order out for delivery
- `delivered` - Order successfully delivered
- `cancelled` - Order cancelled

### Vendor Segments
- `premium_fine_dining` - High-end restaurants (18-22% commission)
- `event_caterers` - Professional catering companies (18-22% commission)
- `niche_specialists` - Specialized cuisine providers (15-20% commission)
- `emerging_premium` - Up-and-coming premium vendors (15-18% commission)

### Vehicle Types
- `premium_van` - Standard premium delivery vehicle
- `thermal_bike` - Temperature-controlled bike delivery
- `setup_truck` - Full setup and service truck
- `refrigerated_unit` - Temperature-monitored cold storage

## Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
# Application base path (for reverse proxy deployments)
APP_BASE_PATH=

# API version
API_VERSION=v1

# Debug mode
DEBUG=false

# CORS origins
CORS_ORIGINS=*
```

## Sample Data

The application automatically seeds sample data on startup including:

- 4 vendors across different segments
- 3 sample orders with different event types
- 3 delivery assignments with various vehicle types

## Architecture

- **FastAPI**: Modern, fast web framework for building APIs
- **Pydantic**: Data validation using Python type hints
- **In-memory Storage**: Simple dict-based storage for development
- **Modular Design**: Separate layers for routes, services, and schemas

## Development

### Project Structure

```
src/
├── __init__.py
├── main.py              # FastAPI application setup
├── schemas.py           # Pydantic models for validation
├── routes/
│   ├── __init__.py
│   └── api.py           # API route handlers
└── services/
    ├── __init__.py
    └── core.py          # Business logic and data operations
```

### Adding New Features

1. Define Pydantic schemas in `src/schemas.py`
2. Add service functions in `src/services/core.py`
3. Create API routes in `src/routes/api.py`
4. Update seed data in `core.py` if needed

## Production Considerations

This implementation uses in-memory storage suitable for development and testing. For production deployment, consider:

- Replace in-memory storage with a proper database (PostgreSQL, MongoDB)
- Add authentication and authorization
- Implement proper logging and monitoring
- Add rate limiting and caching
- Configure HTTPS and security headers
- Set up proper error tracking

## License

This project is part of a coding assessment and is for demonstration purposes only.