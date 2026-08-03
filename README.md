# Route Optimization API

Fleet route planning and optimization system with multi-stop sequencing and capacity constraints.

## Features

- **Route Management**: Create, optimize, and dispatch delivery routes
- **Order Management**: Handle delivery orders with priority and time windows
- **Fleet Management**: Manage vehicles and drivers with capacity constraints
- **Route Optimization**: Automatic sequence optimization with capacity validation
- **Real-time Status**: Track route and order status throughout the delivery process

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run the container
docker build -t route-optimization-api .
docker run -p 8000:8000 route-optimization-api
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

- **OpenAPI Docs**: http://localhost:8000/docs
- **Health Check**: http://localhost:8000/api/v1/health

## API Endpoints

### Routes
- `GET /api/v1/routes` - List all routes with filtering
- `POST /api/v1/routes` - Create new route
- `GET /api/v1/routes/{id}` - Get route details
- `PUT /api/v1/routes/{id}` - Update route
- `DELETE /api/v1/routes/{id}` - Delete route
- `POST /api/v1/routes/{id}/optimize` - Optimize route sequence
- `POST /api/v1/routes/{id}/dispatch` - Dispatch route to driver

### Orders
- `GET /api/v1/orders` - List all orders with filtering and search
- `POST /api/v1/orders` - Create new order
- `GET /api/v1/orders/{id}` - Get order details
- `PUT /api/v1/orders/{id}` - Update order
- `DELETE /api/v1/orders/{id}` - Delete order

### Fleet Management
- `GET /api/v1/fleet` - Get complete fleet overview
- `POST /api/v1/vehicles` - Add new vehicle
- `PUT /api/v1/vehicles/{id}` - Update vehicle
- `POST /api/v1/drivers` - Add new driver
- `PUT /api/v1/drivers/{id}` - Update driver

## Business Logic

### Route Status Flow
1. **DRAFT** - Initial state, allows modifications
2. **OPTIMIZING** - Route optimization in progress
3. **OPTIMIZED** - Route sequence optimized, ready for dispatch
4. **DISPATCHED** - Route assigned to driver and vehicle
5. **IN_PROGRESS** - Route execution started
6. **COMPLETED** - All deliveries completed
7. **CANCELLED** - Route cancelled

### Order Status Flow
1. **PENDING** - Order created, awaiting route assignment
2. **ASSIGNED** - Order assigned to a route
3. **IN_TRANSIT** - Order being delivered
4. **DELIVERED** - Order successfully delivered
5. **CANCELLED** - Order cancelled

### Vehicle Types & License Requirements
- **VAN**: Requires license type B or higher
- **TRUCK**: Requires license type C1 or C

### Capacity Constraints
- Routes validate that total weight, volume, and pallet positions don't exceed vehicle capacity
- Optimization considers these constraints when sequencing stops

## Sample Data

The application includes sample data for testing:
- 3 vehicles (2 vans, 1 truck)
- 3 drivers with different license types
- 4 sample orders with various priorities
- 1 example route with 2 assigned orders

## Environment Configuration

Create a `.env` file for custom configuration:

```bash
# Application base path (for proxy deployment)
APP_BASE_PATH=/route-api

# Development settings
DEBUG=false
LOG_LEVEL=info
```

## Data Storage

This implementation uses in-memory storage for simplicity. All data is reset when the application restarts. For production use, integrate with a proper database system.

## Development

### Project Structure
```
src/
├── main.py          # FastAPI application setup
├── database.py      # In-memory data store
├── models.py        # Data model definitions
├── schemas.py       # Pydantic request/response models
├── routes/
│   └── api.py       # API route handlers
└── services/
    └── core.py      # Business logic and CRUD operations
```

### Adding New Features
1. Update schemas in `src/schemas.py`
2. Add business logic to `src/services/core.py`
3. Create API routes in `src/routes/api.py`
4. Update seed data if needed

### Testing
Use the interactive API documentation at `/docs` to test endpoints, or use tools like curl or Postman:

```bash
# Health check
curl http://localhost:8000/api/v1/health

# List orders
curl http://localhost:8000/api/v1/orders

# Create new order
curl -X POST http://localhost:8000/api/v1/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customer_name": "Test Customer",
    "delivery_address": "123 Test St",
    "delivery_city": "London",
    "delivery_postcode": "SW1 1AA",
    "delivery_date": "2024-01-15",
    "weight_kg": 100,
    "volume_m3": 2.0,
    "pallet_positions": 1
  }'