# Office Lunch Delivery Platform API

API for scheduled lunch delivery with subscriptions and multi-service ordering.

## Features

- **Time Slots**: Manage delivery time slots with capacity tracking and surge pricing
- **Restaurants**: Full CRUD for restaurant management with cuisine types and ratings
- **Menu Items**: Menu management with categories, pricing, and availability
- **Orders**: Order creation with multi-item support, subscription benefits, and status tracking
- **Subscriptions**: Three plan types (office_pass, premium_pass, corporate_pass) with automatic pricing
- **Office Clusters**: Manage office locations for delivery coordination
- **Dashboard**: Real-time statistics and analytics

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

### Docker

```bash
# Build the image
docker build -t office-lunch-api .

# Run the container
docker run -p 8000:8000 office-lunch-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Time Slots
- `GET /api/v1/time-slots` - List time slots (requires date query param)
- `GET /api/v1/time-slots/{id}` - Get time slot details

### Restaurants
- `GET /api/v1/restaurants` - List restaurants
- `POST /api/v1/restaurants` - Create restaurant
- `GET /api/v1/restaurants/{id}` - Get restaurant
- `PUT /api/v1/restaurants/{id}` - Update restaurant
- `DELETE /api/v1/restaurants/{id}` - Delete restaurant

### Menu Items
- `GET /api/v1/menu-items` - List menu items
- `POST /api/v1/menu-items` - Create menu item
- `GET /api/v1/menu-items/{id}` - Get menu item
- `PUT /api/v1/menu-items/{id}` - Update menu item
- `DELETE /api/v1/menu-items/{id}` - Delete menu item

### Orders
- `GET /api/v1/orders` - List orders
- `POST /api/v1/orders` - Create order
- `GET /api/v1/orders/{id}` - Get order
- `PUT /api/v1/orders/{id}` - Update order status
- `DELETE /api/v1/orders/{id}` - Cancel order

### Subscriptions
- `GET /api/v1/subscriptions` - List subscriptions
- `POST /api/v1/subscriptions` - Create subscription
- `GET /api/v1/subscriptions/{id}` - Get subscription
- `PUT /api/v1/subscriptions/{id}` - Update subscription
- `DELETE /api/v1/subscriptions/{id}` - Cancel subscription

### Office Clusters
- `GET /api/v1/office-clusters` - List clusters
- `POST /api/v1/office-clusters` - Create cluster
- `GET /api/v1/office-clusters/{id}` - Get cluster
- `PUT /api/v1/office-clusters/{id}` - Update cluster
- `DELETE /api/v1/office-clusters/{id}` - Delete cluster

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Subscription Plans

| Plan | Price | Benefits |
|------|-------|----------|
| office_pass | $99 | Free delivery |
| premium_pass | $199 | Free delivery + 5% discount |
| corporate_pass | $149 | Free delivery for corporate accounts |

## Order Status Flow

```
pending → confirmed → preparing → ready → out_for_delivery → delivered
    ↓         ↓           ↓         ↓            ↓
cancelled  cancelled  cancelled  cancelled   cancelled
```

## API Documentation

Once running, access the interactive API docs at:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc