# LunchRush Marketplace API

API for lunch delivery marketplace with restaurant discovery, ordering, and delivery tracking.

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

1. Build the image:
```bash
docker build -t lunchrush-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 lunchrush-api
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Restaurants
- `GET /api/v1/restaurants` - List restaurants with filters
- `POST /api/v1/restaurants` - Create a restaurant
- `GET /api/v1/restaurants/{id}` - Get restaurant by ID
- `PUT /api/v1/restaurants/{id}` - Update restaurant
- `DELETE /api/v1/restaurants/{id}` - Delete restaurant

### Menu Items
- `GET /api/v1/menu-items` - List menu items with filters
- `POST /api/v1/menu-items` - Create a menu item
- `GET /api/v1/menu-items/{id}` - Get menu item by ID
- `PUT /api/v1/menu-items/{id}` - Update menu item
- `DELETE /api/v1/menu-items/{id}` - Delete menu item

### Orders
- `GET /api/v1/orders` - List orders with filters
- `POST /api/v1/orders` - Create an order
- `GET /api/v1/orders/{id}` - Get order by ID
- `PUT /api/v1/orders/{id}` - Update order
- `DELETE /api/v1/orders/{id}` - Delete order (pending only)
- `PATCH /api/v1/orders/{id}/status` - Update order status

### Riders
- `GET /api/v1/riders` - List riders with filters
- `POST /api/v1/riders` - Create a rider
- `GET /api/v1/riders/{id}` - Get rider by ID
- `PUT /api/v1/riders/{id}` - Update rider
- `DELETE /api/v1/riders/{id}` - Delete rider
- `PATCH /api/v1/riders/{id}/status` - Update rider status

### Deliveries
- `GET /api/v1/deliveries` - List deliveries with filters
- `POST /api/v1/deliveries` - Create a delivery assignment
- `GET /api/v1/deliveries/{id}` - Get delivery by ID
- `PUT /api/v1/deliveries/{id}` - Update delivery
- `DELETE /api/v1/deliveries/{id}` - Delete delivery (assigned only)
- `PATCH /api/v1/deliveries/{id}/status` - Update delivery status

## Features

- Restaurant discovery with cuisine type and rating filters
- Menu management with categories (executive_power, budget, group, wellness)
- Order creation with automatic fee calculation
- Rider management with zone assignment
- Delivery tracking with on-time metrics
- In-memory data storage (no database required)
- Seed data automatically populated on startup